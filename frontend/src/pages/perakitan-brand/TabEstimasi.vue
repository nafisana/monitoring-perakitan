<!-- Tab Estimasi Order: PPIC memeriksa estimasi brand ini yang sudah dikirim -->
<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import KotakSpek from "../../components/KotakSpek.vue";
import { API } from "../../api.js";
import { tampilkanPesan } from "../../utils/pesan.js";
import {
  formatPeriode,
  formatWaktu,
  hariIni,
  keSenin,
  tambahHari,
} from "../../utils/format.js";

const props = defineProps({
  brandId: { type: Number, required: true },
  aktif: { type: Boolean, default: false },
});

const URL_ESTIMASI = "/api/form-estimasi";

const eoSemua = ref(null); // null = belum dimuat
const filterPeriode = ref("4minggu");
const eoAktif = ref(null); // estimasi yang sedang dibuka (lengkap dengan produk)
const eoProdukBrand = ref([]); // semua produk brand ini (supaya PPIC bisa menambah rakit)
const barisEo = ref([]); // isi tabel detail
const versiTabel = ref(0); // naik tiap dimuat ulang, supaya baris tabel dibuat ulang
const tabel = ref(null);
let fokusBerikut = null; // setelah Enter: kotak di baris berikutnya { baris, kolom }

// ========== 1. AMBIL DATA ==========
async function muatEstimasi() {
  try {
    const semua = await API.get(URL_ESTIMASI);
    // Hanya estimasi brand ini yang sedang berlaku (dikirim), terbaru di atas.
    // Form yang sudah digantikan revisi tidak ditampilkan.
    eoSemua.value = semua
      .filter((e) => e.status === "dikirim" && e.brand_id === props.brandId)
      .sort(
        (a, b) =>
          String(b.periode).localeCompare(String(a.periode)) || b.id - a.id,
      );
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== 2. TAMPILAN DAFTAR ==========
const teksJumlah = computed(() => {
  const semua = eoSemua.value || [];
  const perluDicek = semua.filter((e) => !e.diterima_pada).length;
  return (
    `${semua.length} estimasi` +
    (perluDicek ? ` · ${perluDicek} perlu dicek` : "")
  );
});

const eoTampil = computed(() => {
  const semua = eoSemua.value || [];
  if (filterPeriode.value === "semua") return semua;
  // 4 minggu: 2 minggu lalu, minggu ini, dan minggu depan
  const senin = keSenin(hariIni());
  const awal = tambahHari(senin, -14);
  const akhir = tambahHari(senin, 7);
  return semua.filter((e) => {
    const periode = String(e.periode).slice(0, 10);
    return periode >= awal && periode <= akhir;
  });
});

// ========== 3. TAMPILAN DETAIL ==========
async function bukaEstimasi(id) {
  try {
    const [estimasi, produk] = await Promise.all([
      API.get(`${URL_ESTIMASI}/${id}`),
      API.get("/api/produk"),
    ]);
    // Semua produk brand ini, urut kode produk (JSP T-2 sebelum JSP T-10)
    eoProdukBrand.value = produk
      .filter((p) => p.brand_id === props.brandId)
      .sort((a, b) =>
        String(a.kode_produk || "").localeCompare(
          String(b.kode_produk || ""),
          "id",
          { numeric: true },
        ),
      );
    eoAktif.value = estimasi;
    siapkanBaris();
    versiTabel.value++;
    // Setelah Enter: kursor ke baris berikutnya
    await nextTick();
    fokusKotakBerikut();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

function kembaliKeDaftar() {
  eoAktif.value = null;
  muatEstimasi();
}

// Progres: berapa baris yang sudah diterima / ditolak
const jumlahDiperiksa = computed(
  () => eoAktif.value.produk.filter((p) => p.status_ppic !== "menunggu").length,
);

// Semua produk brand tampil. Yang tidak diisi marketing: estimasi "-",
// PPIC tinggal isi angka rakit lalu klik ✓.
function siapkanBaris() {
  const e = eoAktif.value;
  const adaRevisi = e.revisi_ke > 0;

  // Qty versi sebelumnya per produk (untuk highlight perubahan)
  const qtySebelumnya = {};
  (e.produk_sebelumnya || []).forEach(
    (p) => (qtySebelumnya[p.produk_id] = p.qty_marketing),
  );

  barisEo.value = eoProdukBrand.value.map((produk) => {
    const p = e.produk.find((baris) => baris.produk_id === produk.id); // undefined = belum ada di form
    const qtyLama = adaRevisi ? qtySebelumnya[produk.id] : undefined;
    const dihapusDiRevisi = qtyLama !== undefined && Number(qtyLama) > 0;
    const b = {
      produk,
      p,
      depan: p ? (p.rakit_minggu_depan ?? "") : "",
      sisa: p ? (p.rakit_sisa_minggu_ini ?? "") : "",
      ket: p ? p.keterangan || "" : "",
      kelas: "",
      tanda: null, // { teks, kelas } di samping nama produk
      qtyTeks: "-",
      sebelumnya: "", // "Sebelumnya: 78" kecil di bawah estimasi
      ditolak: false,
    };
    const tandaDihapus = {
      teks: "Dihapus pada revisi ini",
      kelas: "tanda-perubahan dihapus",
    };

    // Produk yang tidak ada di form marketing
    if (!p) {
      if (dihapusDiRevisi) {
        b.sebelumnya = `Sebelumnya: ${qtyLama}`;
        b.tanda = tandaDihapus;
      }
      return b;
    }

    // Produk yang ada di form
    const dariMarketing = Number(p.qty_marketing) > 0; // 0 = baris tambahan PPIC
    const produkBaru = adaRevisi && dariMarketing && qtyLama === undefined;
    const qtyBerubah =
      dariMarketing &&
      qtyLama !== undefined &&
      Number(qtyLama) !== Number(p.qty_marketing);

    // Warna baris: perubahan revisi lebih penting dari beda angka PPIC
    if (produkBaru) b.kelas = "baris-baru";
    else if (qtyBerubah) b.kelas = "baris-berubah";
    else if (Number(p.rakit_minggu_depan) !== Number(p.qty_marketing))
      b.kelas = "beda";

    if (produkBaru)
      b.tanda = {
        teks: "Produk baru pada revisi ini",
        kelas: "tanda-perubahan baru",
      };
    if (!dariMarketing && dihapusDiRevisi) b.tanda = tandaDihapus;

    b.qtyTeks = dariMarketing ? String(p.qty_marketing) : "-";
    if (qtyBerubah || (!dariMarketing && dihapusDiRevisi))
      b.sebelumnya = `Sebelumnya: ${qtyLama}`;

    // Saat ditolak, angka dikunci di 0
    b.ditolak = p.status_ppic === "ditolak";
    return b;
  });
}

// Kotak isian di baris ke-n, kolom depan / sisa / ket
function kotakDi(baris, kolom) {
  const tr = tabel.value && tabel.value.rows[baris];
  return tr && tr.querySelector(`[data-kolom="${kolom}"]`);
}

// Fokus ke kotak yang diingat setelah tabel digambar ulang
function fokusKotakBerikut() {
  if (!fokusBerikut) return;
  const { baris, kolom } = fokusBerikut;
  fokusBerikut = null;
  const kotak = kotakDi(baris, kolom);
  if (kotak && !kotak.disabled) {
    kotak.focus();
    if (kotak.select) kotak.select();
  }
}

// Tekan Enter di kotak isian = simpan baris itu, lalu kursor pindah ke baris
// berikutnya (kolom yang sama), seperti di Excel
function enterBaris(event, b, urutan) {
  fokusBerikut = { baris: urutan + 1, kolom: event.target.dataset.kolom };
  // Produk di form: simpan dengan status sekarang (ditolak tetap ditolak)
  if (b.p) simpanBaris(b, b.ditolak ? "ditolak" : "diterima", urutan);
  else tambahRakitPpic(b, urutan);
}

// ========== 4. TERIMA FORM ==========
async function terimaForm() {
  try {
    await API.put(`${URL_ESTIMASI}/${eoAktif.value.id}/terima`);
    tampilkanPesan(
      "Form diterima. Marketing akan melihat tanda Diterima PPIC.",
    );
    await bukaEstimasi(eoAktif.value.id);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// PPIC sudah mulai memproses, berarti form otomatis dianggap diterima
async function terimaOtomatis() {
  if (!eoAktif.value.diterima_pada)
    await API.put(`${URL_ESTIMASI}/${eoAktif.value.id}/terima`);
}

// ========== 5. TERIMA / TOLAK SATU BARIS ==========
async function simpanBaris(b, status, urutan) {
  const keterangan = b.ket.trim();

  if (status === "ditolak" && !keterangan) {
    fokusBerikut = null;
    tampilkanPesan("Isi alasan penolakan pada kolom keterangan.", "error");
    kotakDi(urutan, "ket").focus();
    return;
  }

  try {
    await API.put(`${URL_ESTIMASI}/produk/${b.p.id}/ppic`, {
      status_ppic: status,
      rakit_minggu_depan: Number(b.depan) || 0,
      rakit_sisa_minggu_ini: Number(b.sisa) || 0,
      keterangan,
    });
    await terimaOtomatis();
    await bukaEstimasi(eoAktif.value.id); // muat ulang supaya angka & progres terbaru
  } catch (err) {
    fokusBerikut = null;
    tampilkanPesan(err.message, "error");
  }
}

// ========== 6. PPIC MENAMBAH RAKIT PRODUK YANG TIDAK ADA DI FORM ==========
async function tambahRakitPpic(b, urutan) {
  const rakitDepan = Number(b.depan) || 0;
  const rakitSisa = Number(b.sisa) || 0;
  if (rakitDepan === 0 && rakitSisa === 0) {
    fokusBerikut = null;
    tampilkanPesan(
      `Isi angka rakit untuk ${b.produk.nama_produk} dulu.`,
      "error",
    );
    kotakDi(urutan, "depan").focus();
    return;
  }

  try {
    await API.post(`${URL_ESTIMASI}/${eoAktif.value.id}/ppic`, {
      produk_id: b.produk.id,
      rakit_minggu_depan: rakitDepan,
      rakit_sisa_minggu_ini: rakitSisa,
      keterangan: b.ket.trim(),
    });
    await terimaOtomatis();
    await bukaEstimasi(eoAktif.value.id);
  } catch (err) {
    fokusBerikut = null;
    tampilkanPesan(err.message, "error");
  }
}

onMounted(muatEstimasi);
</script>

<template>
  <section id="tab-estimasi" :class="['isi-tab', { aktif }]">
    <!-- Tampilan 1: daftar estimasi yang sudah dikirim -->
    <div id="eo-daftar" :hidden="!!eoAktif">
      <div class="baris-filter">
        <select id="eo-filter-periode" v-model="filterPeriode">
          <option value="4minggu">4 minggu</option>
          <option value="semua">Semua periode</option>
        </select>
        <span id="eo-jumlah" class="info-jumlah">{{ teksJumlah }}</span>
      </div>
      <div v-if="eoSemua" id="eo-daftar-estimasi">
        <p v-if="eoSemua.length === 0" class="kosong">
          Belum ada estimasi yang dikirim marketing
        </p>
        <p v-else-if="eoTampil.length === 0" class="kosong">
          Tidak ada estimasi dalam 4 minggu ini
        </p>
        <div
          v-for="e in eoTampil"
          :key="e.id"
          :class="[
            'kartu-data',
            'kartu-estimasi',
            { 'perlu-dicek': !e.diterima_pada },
          ]"
          @click="bukaEstimasi(e.id)"
        >
          <div class="kepala-kartu">
            <div>
              <!-- Nomor order + "· Revisi ke-1" -->
              <div class="subjudul-kartu">
                {{ e.no_order
                }}<span v-if="e.revisi_ke > 0" class="teks-revisi">
                  · Revisi ke-{{ e.revisi_ke }}</span
                >
              </div>
              <div class="judul-kartu">
                Periode {{ formatPeriode(e.periode, e.periode_selesai) }}
              </div>
              <div
                v-if="e.revisi_ke > 0 && e.alasan_revisi"
                class="alasan-kartu"
              >
                Alasan revisi: {{ e.alasan_revisi }}
              </div>
            </div>
            <!-- Kanan kartu: satu lencana, Perlu dicek atau Diterima -->
            <div class="aksi-kartu">
              <span v-if="e.diterima_pada" class="lencana-diterima"
                >Diterima</span
              ><span v-else class="lencana-perlu-dicek">Perlu dicek</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tampilan 2: periksa satu estimasi -->
    <div v-if="eoAktif" id="eo-detail">
      <button
        type="button"
        id="eo-kembali"
        class="sekunder"
        @click="kembaliKeDaftar"
      >
        &larr; Kembali ke daftar
      </button>

      <div class="kartu-data">
        <div class="kepala-kartu">
          <div>
            <div id="eo-no-order" class="subjudul-kartu">
              {{ eoAktif.no_order
              }}<span v-if="eoAktif.revisi_ke > 0" class="teks-revisi">
                · Revisi ke-{{ eoAktif.revisi_ke }}</span
              >
            </div>
            <div id="eo-judul" class="judul-kartu">
              Periode
              {{ formatPeriode(eoAktif.periode, eoAktif.periode_selesai) }}
            </div>
          </div>
          <!-- Tombol Terima form (atau lencana Diterima) + progres -->
          <span id="eo-aksi-tambahan" class="eo-aksi-tambahan"
            ><span v-if="eoAktif.diterima_pada" class="lencana-diterima"
              >Diterima</span
            ><button v-else type="button" @click="terimaForm">
              Terima form</button
            ><span
              id="eo-progres"
              :class="[
                'lencana-progres',
                { selesai: jumlahDiperiksa === eoAktif.produk.length },
              ]"
              >{{ jumlahDiperiksa }} /
              {{ eoAktif.produk.length }} diperiksa</span
            ></span
          >
        </div>

        <!-- Alasan revisi di atas info -->
        <div
          id="eo-catatan"
          class="catatan-revisi"
          :hidden="!(eoAktif.revisi_ke > 0)"
        >
          Alasan revisi: {{ eoAktif.alasan_revisi || "-" }}
        </div>

        <div id="eo-info" class="spek-grid">
          <KotakSpek
            label="Periode"
            :nilai="formatPeriode(eoAktif.periode, eoAktif.periode_selesai)"
          />
          <KotakSpek
            label="Dikirim pada"
            :nilai="formatWaktu(eoAktif.dikirim_pada)"
          />
        </div>

        <p class="petunjuk">
          Jika barang jadi masih dalam keadaan aman/cukup/overload, jangan
          dirakitkan dahulu. Sesuaikan estimasi rakit, lalu klik
          <strong>✓</strong> untuk menerima atau <strong>✗</strong> untuk
          menolak. Menolak wajib mengisi keterangan. Segera konfirmasi jika ada
          masalah dalam produk tersebut.
        </p>

        <div class="gulir-tabel">
          <table class="tabel-item tabel-ppic">
            <thead>
              <tr>
                <th>Kode produk</th>
                <th>Nama produk</th>
                <th>Estimasi</th>
                <th>Rakit minggu depan</th>
                <th>Sisa minggu ini</th>
                <th>Keterangan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="eo-tabel" ref="tabel" :key="versiTabel">
              <tr v-if="barisEo.length === 0">
                <td colspan="8" class="kosong">
                  Brand ini belum punya produk.
                </td>
              </tr>
              <tr
                v-for="(b, urutan) in barisEo"
                :key="b.produk.id"
                :class="b.kelas"
              >
                <td class="kode-item">{{ b.produk.kode_produk || "-" }}</td>
                <td>
                  {{ b.produk.nama_produk
                  }}<span v-if="b.tanda" :class="b.tanda.kelas">{{
                    b.tanda.teks
                  }}</span>
                </td>
                <!-- Revisi: angka versi sebelumnya ditulis kecil di bawahnya -->
                <td>
                  {{ b.qtyTeks
                  }}<span v-if="b.sebelumnya" class="qty-sebelumnya">{{
                    b.sebelumnya
                  }}</span>
                </td>
                <td>
                  <input
                    v-model="b.depan"
                    type="number"
                    min="0"
                    class="input-angka"
                    data-kolom="depan"
                    :disabled="b.ditolak"
                    @keydown.enter.prevent="enterBaris($event, b, urutan)"
                  />
                </td>
                <td>
                  <input
                    v-model="b.sisa"
                    type="number"
                    min="0"
                    class="input-angka"
                    data-kolom="sisa"
                    :disabled="b.ditolak"
                    @keydown.enter.prevent="enterBaris($event, b, urutan)"
                  />
                </td>
                <td>
                  <input
                    v-model="b.ket"
                    type="text"
                    class="input-keterangan"
                    placeholder="Keterangan..."
                    data-kolom="ket"
                    @keydown.enter.prevent="enterBaris($event, b, urutan)"
                  />
                </td>
                <td v-if="b.p" :class="`ppic-${b.p.status_ppic}`">
                  {{ b.p.status_ppic }}
                </td>
                <td v-else>-</td>
                <!-- Tombol ✓ terima dan ✗ tolak -->
                <td>
                  <div class="aksi-ppic">
                    <button
                      v-if="b.p"
                      type="button"
                      class="terima kecil"
                      @click="simpanBaris(b, 'diterima', urutan)"
                    >
                      ✓
                    </button>
                    <button
                      v-if="b.p"
                      type="button"
                      class="tolak kecil"
                      @click="simpanBaris(b, 'ditolak', urutan)"
                    >
                      ✗
                    </button>
                    <button
                      v-else
                      type="button"
                      class="terima kecil"
                      @click="tambahRakitPpic(b, urutan)"
                    >
                      ✓
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
