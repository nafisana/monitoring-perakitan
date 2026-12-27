<!-- Tab Estimasi Order: PPIC memeriksa estimasi brand ini yang sudah dikirim -->
<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import KotakSpek from "../../components/KotakSpek.vue";
import { API } from "../../api.js";
import { mulaiMemuat, selesaiMemuat } from "../../utils/memuat.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";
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
const tabel = ref(null);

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
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

async function kembaliKeDaftar() {
  const jumlahBelum = await tungguTersimpan();
  if (
    jumlahBelum > 0 &&
    !(await konfirmasi(
      `${jumlahBelum} baris belum tersimpan dan akan hilang. Tetap kembali ke daftar?`,
      "Tetap kembali",
    ))
  )
    return;
  barisEo.value = [];
  eoAktif.value = null;
  muatEstimasi();
}

// Progres: berapa baris yang sudah diterima / ditolak
const jumlahDiperiksa = computed(
  () => eoAktif.value.produk.filter((p) => p.status_ppic !== "menunggu").length,
);

// Kuning kalau angka rakit PPIC beda dari estimasi marketing
const kelasBeda = (p) =>
  Number(p.rakit_minggu_depan) !== Number(p.qty_marketing) ? "beda" : "";

// Semua produk brand tampil. Yang tidak diisi marketing: estimasi "-",
// PPIC tinggal isi angka rakitnya.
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
      diminta: null, // isi terakhir yang harus tersimpan
      proses: null, // penyimpanan yang sedang berjalan
      gagal: "", // alasan gagal tersimpan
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
    else b.kelas = kelasBeda(p);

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

// Enter / panah bawah = kotak di bawahnya, panah atas = di atasnya, kolom yang sama.
// Hanya pindah dan menyimpan isian, tidak menerima atau menolak produk
function pindahBaris(e, b) {
  let arah = 0;
  if (e.key === "Enter" || e.key === "ArrowDown") arah = 1;
  if (e.key === "ArrowUp") arah = -1;
  if (arah === 0) return;
  e.preventDefault(); // panah tidak mengubah angkanya
  const kotak = e.target;
  // Kotak yang dikunci (produk ditolak) dilewati
  const semuaKotak = [
    ...tabel.value.querySelectorAll(
      `[data-kolom="${kotak.dataset.kolom}"]:not(:disabled)`,
    ),
  ];
  const tujuan = semuaKotak[semuaKotak.indexOf(kotak) + arah] || kotak;
  kotak.blur(); // isian berubah -> "change" -> tersimpan
  if (b.gagal) simpanBaris(b); // isian sama tapi tadi gagal: coba lagi
  if (document.querySelector("dialog[open]")) return; // ada pesan yang harus dibaca dulu
  tujuan.focus();
  tujuan.select(); // isi lama langsung terseleksi, tinggal ketik
}

// ========== 4. TERIMA FORM ==========
async function terimaForm() {
  try {
    await tandaiDiterima(eoAktif.value);
    tampilkanPesan(
      "Form diterima. Marketing akan melihat tanda Diterima PPIC.",
    );
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// diam = tanpa "Mohon tunggu..."
async function tandaiDiterima(e, diam) {
  if (e.diterima_pada) return;
  await API.put(`${URL_ESTIMASI}/${e.id}/terima`, undefined, diam);
  e.diterima_pada = new Date().toISOString();
}

// ========== 5. TERIMA / TOLAK SATU BARIS ==========
async function terimaBaris(b, urutan) {
  if (!b.p && !adaAngka(b)) {
    await tampilkanPesan(
      `Isi angka rakit untuk ${b.produk.nama_produk} dulu.`,
      "error",
    );
    kotakDi(urutan, "depan").focus();
    return;
  }
  simpanBaris(b, "diterima");
}

async function tolakBaris(b, urutan) {
  if (!b.ket.trim()) {
    await tampilkanPesan(
      "Isi alasan penolakan pada kolom keterangan.",
      "error",
    );
    kotakDi(urutan, "ket").focus();
    return;
  }
  simpanBaris(b, "ditolak");
}

// ========== 6. SIMPAN SATU BARIS ==========
// Disimpan di belakang layar tanpa "Mohon tunggu...", supaya bisa terus mengetik.
// Satu baris satu penyimpanan: kalau isinya diganti lagi, disimpan setelah yang ini.
const adaAngka = (b) => Number(b.depan) > 0 || Number(b.sisa) > 0;

// Isian berubah: simpan dengan status yang sekarang (menunggu tetap menunggu)
function simpanIsian(b) {
  if (b.ditolak && !b.ket.trim()) {
    b.ket = b.p.keterangan || "";
    tampilkanPesan("Produk yang ditolak wajib punya keterangan.", "error");
    return;
  }
  // Produk di luar form baru bisa disimpan kalau angka rakitnya diisi
  if (!b.p && !b.proses && !b.gagal && !adaAngka(b)) return;
  simpanBaris(b);
}

function simpanBaris(b, status) {
  b.diminta = {
    // Produk yang ditambah PPIC sendiri langsung diterima
    status_ppic:
      status || b.diminta?.status_ppic || b.p?.status_ppic || "diterima",
    rakit_minggu_depan: Math.max(0, Number(b.depan) || 0),
    rakit_sisa_minggu_ini: Math.max(0, Number(b.sisa) || 0),
    keterangan: b.ket.trim(),
  };
  if (!b.proses) {
    b.proses = prosesSimpan(b).finally(() => (b.proses = null));
  }
  return b.proses;
}

async function prosesSimpan(b) {
  const e = eoAktif.value;
  try {
    // Tadi gagal: cek dulu di server, mungkin produknya sudah tercatat
    if (b.gagal) {
      b.gagal = "";
      if (!b.p) {
        const terbaru = await API.get(`${URL_ESTIMASI}/${e.id}`, true);
        const p = terbaru.produk.find((x) => x.produk_id === b.produk.id);
        if (p) pasangProduk(e, b, p);
      }
    }
    let isi;
    do {
      isi = b.diminta;
      await kirimBaris(e, b, isi);
    } while (isi !== b.diminta);
    b.diminta = null;
    // PPIC sudah mulai memproses, berarti form otomatis dianggap diterima
    if (b.p) await tandaiDiterima(e, true);
  } catch (err) {
    b.gagal = err.message;
  }
}

async function kirimBaris(e, b, isi) {
  if (b.p) {
    await API.put(`${URL_ESTIMASI}/produk/${b.p.id}/ppic`, isi, true);
  } else if (isi.rakit_minggu_depan > 0 || isi.rakit_sisa_minggu_ini > 0) {
    const baru = await API.post(
      `${URL_ESTIMASI}/${e.id}/ppic`,
      { produk_id: b.produk.id, ...isi },
      true,
    );
    pasangProduk(e, b, { ...baru, qty_marketing: 0 });
  } else {
    return; // angkanya dikosongkan lagi sebelum sempat tersimpan
  }

  Object.assign(b.p, isi);
  b.ditolak = isi.status_ppic === "ditolak";
  // Saat ditolak, angka dikunci di 0
  if (b.ditolak) {
    Object.assign(b.p, { rakit_minggu_depan: 0, rakit_sisa_minggu_ini: 0 });
    b.depan = 0;
    b.sisa = 0;
  }
  // Warna perubahan revisi lebih penting dari beda angka PPIC
  if (!["baris-baru", "baris-berubah"].includes(b.kelas)) {
    b.kelas = kelasBeda(b.p);
  }
}

// Produk di luar form yang sudah tersimpan ikut masuk daftar produk form
function pasangProduk(e, b, p) {
  e.produk.push(p);
  b.p = e.produk[e.produk.length - 1];
}

// Tunggu semua isian tersimpan (yang gagal dicoba sekali lagi).
// Hasilnya jumlah baris yang tetap belum tersimpan
async function tungguTersimpan() {
  mulaiMemuat();
  try {
    await Promise.all(barisEo.value.map((b) => b.proses));
    await Promise.all(
      barisEo.value.filter((b) => b.gagal).map((b) => simpanBaris(b)),
    );
  } finally {
    selesaiMemuat();
  }
  return barisEo.value.filter(belumTersimpan).length;
}

// Gagal, atau keterangan diisi tapi angka rakitnya belum (produk di luar form)
const belumTersimpan = (b) => b.gagal || (!b.p && b.ket.trim());

// Tab browser ditutup saat masih ada yang belum tersimpan: browser bertanya dulu
function cegahTutup(e) {
  if (barisEo.value.some((b) => b.proses || belumTersimpan(b)))
    e.preventDefault();
}

// Pindah tab halaman menunggu isian tersimpan, supaya hitungan tab lain benar
defineExpose({ tungguTersimpan });

onMounted(() => {
  muatEstimasi();
  window.addEventListener("beforeunload", cegahTutup);
});
onUnmounted(() => window.removeEventListener("beforeunload", cegahTutup));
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
            <!-- Kanan kartu: status Perlu dicek atau Diterima -->
            <div class="aksi-kartu">
              <span
                v-if="e.diterima_pada"
                class="lencana-status status-diterima"
                >Diterima</span
              ><span v-else class="lencana-status status-perlu-dicek"
                >Perlu dicek</span
              >
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tampilan 2: periksa satu estimasi -->
    <div v-if="eoAktif" id="eo-detail">
      <a href="#" class="link-kembali" @click.prevent="kembaliKeDaftar"
        >‹ Kembali ke daftar</a
      >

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
          <!-- Tombol Terima form (atau status Diterima) + progres -->
          <span id="eo-aksi-tambahan" class="eo-aksi-tambahan"
            ><span
              v-if="eoAktif.diterima_pada"
              class="lencana-status status-diterima"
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
            label="Dikirim pada"
            :nilai="formatWaktu(eoAktif.dikirim_pada)"
          />
          <KotakSpek
            v-if="eoAktif.diterima_pada"
            label="Diterima PPIC"
            :nilai="formatWaktu(eoAktif.diterima_pada)"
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
            <tbody id="eo-tabel" ref="tabel">
              <tr v-if="barisEo.length === 0">
                <td colspan="8" class="kosong">
                  Brand ini belum punya produk.
                </td>
              </tr>
              <tr
                v-for="(b, urutan) in barisEo"
                :key="b.produk.id"
                :class="[b.kelas, { 'baris-gagal': b.gagal }]"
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
                    @change="simpanIsian(b)"
                    @keydown="pindahBaris($event, b)"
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
                    @change="simpanIsian(b)"
                    @keydown="pindahBaris($event, b)"
                  />
                </td>
                <td>
                  <input
                    v-model="b.ket"
                    type="text"
                    class="input-keterangan"
                    placeholder="Keterangan..."
                    data-kolom="ket"
                    @change="simpanIsian(b)"
                    @keydown="pindahBaris($event, b)"
                  />
                </td>
                <td v-if="b.gagal">
                  <a
                    href="#"
                    class="simpan-gagal"
                    :title="b.gagal"
                    @click.prevent="simpanBaris(b)"
                    >Gagal, coba lagi</a
                  >
                </td>
                <td v-else-if="b.p" :class="`ppic-${b.p.status_ppic}`">
                  {{ b.p.status_ppic }}
                </td>
                <td v-else>-</td>
                <!-- Tombol ✓ terima dan ✗ tolak -->
                <td>
                  <div class="aksi-ppic">
                    <button
                      type="button"
                      class="terima kecil"
                      @click="terimaBaris(b, urutan)"
                    >
                      ✓
                    </button>
                    <button
                      v-if="b.p"
                      type="button"
                      class="tolak kecil"
                      @click="tolakBaris(b, urutan)"
                    >
                      ✗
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
