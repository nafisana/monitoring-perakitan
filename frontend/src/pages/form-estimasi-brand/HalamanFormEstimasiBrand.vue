<!-- Form Estimasi per brand (marketing): daftar estimasi, buat, isi angka, kirim, revisi -->
<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import KotakSpek from "../../components/KotakSpek.vue";
import LencanaStatus from "../../components/LencanaStatus.vue";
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

// Brand diambil dari alamat halaman, contoh: form-estimasi-brand.html?brand=1
const BRAND_ID = Number(new URLSearchParams(location.search).get("brand"));
const URL_ESTIMASI = "/api/form-estimasi";

const brand = ref(null);
const semuaEstimasi = ref([]); // hanya estimasi brand ini
const semuaProduk = ref([]); // hanya produk brand ini
const estimasiAktif = ref(null); // estimasi yang sedang dibuka (lengkap dengan produk)
const filterPeriode = ref("4minggu");
const filterStatus = ref("");
const barisDraft = ref([]); // isi tabel saat draft
const modalBuat = ref(null);
const isianBuat = ref({ periode: "", periode_selesai: "" });
const modalRevisi = ref(null);
const alasanRevisi = ref("");

// ========== AMBIL DATA ==========
async function muatData() {
  try {
    const [estimasi, daftarBrand, produk] = await Promise.all([
      API.get(URL_ESTIMASI),
      API.get("/api/brand"),
      API.get("/api/produk"),
    ]);
    const b = daftarBrand.find((x) => x.id === BRAND_ID);
    if (!b) {
      tampilkanPesan("Brand tidak ditemukan", "error");
      return;
    }
    brand.value = b;
    document.title = `Form Estimasi · ${b.nama_brand}`;
    semuaEstimasi.value = estimasi.filter((e) => e.brand_id === BRAND_ID);
    // Urut kode produk (JSP T-2 sebelum JSP T-10)
    semuaProduk.value = produk
      .filter((p) => p.brand_id === BRAND_ID)
      .sort((a, b) =>
        String(a.kode_produk || "").localeCompare(
          String(b.kode_produk || ""),
          "id",
          { numeric: true },
        ),
      );
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== TAMPILAN DAFTAR ==========
const hasil = computed(() => {
  // 4 minggu: 2 minggu lalu, minggu ini, dan minggu depan
  const senin = keSenin(hariIni());
  const awal = tambahHari(senin, -14);
  const akhir = tambahHari(senin, 7);
  return (
    semuaEstimasi.value
      // Default: hanya yang berlaku (form digantikan disembunyikan)
      .filter((e) =>
        filterStatus.value
          ? e.status === filterStatus.value
          : e.status !== "digantikan",
      )
      .filter(
        (e) =>
          filterPeriode.value === "semua" ||
          (String(e.periode).slice(0, 10) >= awal &&
            String(e.periode).slice(0, 10) <= akhir),
      )
      // periode terbaru di atas
      .sort(
        (a, b) =>
          String(b.periode).localeCompare(String(a.periode)) || b.id - a.id,
      )
  );
});

// ========== BUAT ESTIMASI BARU ==========
function bukaModalBuat() {
  isianBuat.value = { periode: "", periode_selesai: "" };
  modalBuat.value.showModal();
}

async function simpanEstimasiBaru() {
  const { periode, periode_selesai } = isianBuat.value;
  if (periode_selesai < periode) {
    tampilkanPesan("Tanggal sampai tidak boleh sebelum tanggal dari", "error");
    return;
  }

  // Satu periode, satu form aktif: kalau sudah ada, tawarkan buka form itu
  const sudahAda = semuaEstimasi.value.find(
    (e) =>
      e.status !== "digantikan" &&
      String(e.periode).slice(0, 10) === periode &&
      String(e.periode_selesai).slice(0, 10) === periode_selesai,
  );
  if (sudahAda) {
    modalBuat.value.close();
    const teks =
      sudahAda.status === "dikirim"
        ? `Periode ini sudah ada form terkirim (${sudahAda.no_order}). Buka form itu untuk membuat revisi?`
        : `Periode ini sudah ada draft (${sudahAda.no_order}). Buka draft itu?`;
    if (await konfirmasi(teks, "Buka form")) bukaDetail(sudahAda.id);
    return;
  }

  try {
    const baru = await API.post(URL_ESTIMASI, {
      brand_id: BRAND_ID,
      periode,
      periode_selesai,
    });
    modalBuat.value.close();
    tampilkanPesan(
      `Estimasi ${baru.no_order} dibuat. Silakan isi angka estimasinya.`,
    );
    await muatData();
    bukaDetail(baru.id);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Hapus estimasi (hanya draft)
async function hapusEstimasi(e) {
  if (
    !(await konfirmasi(`Hapus estimasi ${e.no_order} beserta semua produknya?`))
  )
    return;
  try {
    await API.hapus(`${URL_ESTIMASI}/${e.id}`);
    tampilkanPesan("Estimasi berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== TAMPILAN DETAIL ==========
async function bukaDetail(id) {
  try {
    const e = await API.get(`${URL_ESTIMASI}/${id}`);
    estimasiAktif.value = e;
    if (e.status === "draft") siapkanBarisDraft();
    else barisDraft.value = [];
    window.scrollTo(0, 0);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

async function kembaliKeDaftar() {
  const jumlahGagal = await tungguTersimpan();
  if (
    jumlahGagal > 0 &&
    !(await konfirmasi(
      `${jumlahGagal} angka belum tersimpan dan akan hilang. Tetap kembali ke daftar?`,
      "Tetap kembali",
    ))
  )
    return;
  barisDraft.value = [];
  estimasiAktif.value = null;
  muatData();
}

// Jumlah produk yang estimasinya diisi (lebih dari 0)
const jumlahProdukTerisi = computed(
  () =>
    estimasiAktif.value.produk.filter((p) => Number(p.qty_marketing) > 0)
      .length,
);

// Qty versi sebelumnya per produk (untuk tanda perubahan revisi)
const qtySebelumnya = computed(() => {
  const peta = {};
  (estimasiAktif.value.produk_sebelumnya || []).forEach(
    (p) => (peta[p.produk_id] = p.qty_marketing),
  );
  return peta;
});

// Kelas baris draft revisi: baru / berubah / dihapus dibanding versi sebelumnya
function kelasBarisDraft(qtyLama, qtySekarang) {
  if (qtyLama === undefined) {
    return qtySekarang > 0 && estimasiAktif.value.revisi_ke > 0
      ? "baris-baru"
      : "";
  }
  if (qtySekarang === 0) return "baris-dihapus";
  if (Number(qtyLama) !== qtySekarang) return "baris-berubah";
  return "";
}

// Saat DRAFT: semua produk brand tampil
function siapkanBarisDraft() {
  const e = estimasiAktif.value;
  const adaRevisi = e.revisi_ke > 0;
  barisDraft.value = semuaProduk.value.map((produk) => {
    const baris = e.produk.find((p) => p.produk_id === produk.id);
    const qtyAwal = baris ? Number(baris.qty_marketing) : 0;
    const qtyLama = adaRevisi ? qtySebelumnya.value[produk.id] : undefined;
    return {
      produk,
      qtyLama,
      nilai: qtyAwal > 0 ? qtyAwal : "",
      qtyDiminta: qtyAwal, // angka terakhir yang harus tersimpan
      proses: null, // penyimpanan yang sedang berjalan
      gagal: "", // alasan gagal tersimpan
      kelas: kelasBarisDraft(qtyLama, qtyAwal),
      // Angka versi sebelumnya ditulis kecil kalau berubah
      sebelumnya:
        qtyLama !== undefined && Number(qtyLama) !== qtyAwal
          ? `Sebelumnya: ${qtyLama}`
          : "",
    };
  });
}

// Enter / panah bawah = kotak di bawahnya, panah atas = di atasnya (seperti Excel)
function pindahQty(e, b) {
  let arah = 0;
  if (e.key === "Enter" || e.key === "ArrowDown") arah = 1;
  if (e.key === "ArrowUp") arah = -1;
  if (arah === 0) return;
  e.preventDefault(); // panah tidak mengubah angkanya
  const kotak = e.target;
  const semuaKotak = [...kotak.closest("tbody").querySelectorAll(".input-qty")];
  kotak.blur(); // angka berubah -> "change" -> tersimpan
  if (b.gagal) simpanQty(b); // angka sama tapi tadi gagal: coba lagi
  // Di baris paling ujung: tetap di kotak ini
  const tujuan = semuaKotak[semuaKotak.indexOf(kotak) + arah] || kotak;
  tujuan.focus();
  tujuan.select(); // isi lama langsung terseleksi, tinggal ketik
}

// ========== SIMPAN ANGKA ESTIMASI (saat draft) ==========
// Disimpan di belakang layar tanpa "Mohon tunggu...", supaya bisa terus mengetik.
// Satu baris satu penyimpanan: kalau angkanya diganti lagi, disimpan setelah yang ini.
function simpanQty(b) {
  b.qtyDiminta = Math.max(0, Number(b.nilai) || 0);
  if (b.qtyDiminta === 0) b.nilai = "";
  if (!b.proses) {
    b.proses = prosesSimpan(b).finally(() => (b.proses = null));
  }
  return b.proses;
}

async function prosesSimpan(b) {
  const e = estimasiAktif.value;
  try {
    // Tadi gagal: cek dulu isi di server, supaya produk tidak tercatat dua kali
    if (b.gagal) {
      b.gagal = "";
      const terbaru = await API.get(`${URL_ESTIMASI}/${e.id}`, true);
      // Hanya baris ini yang diganti, baris lain mungkin sedang disimpan
      const bukanIni = (p) => p.produk_id !== b.produk.id;
      e.produk = [
        ...e.produk.filter(bukanIni),
        ...terbaru.produk.filter((p) => !bukanIni(p)),
      ];
    }
    let qty;
    do {
      qty = b.qtyDiminta;
      await kirimQty(e, b.produk.id, qty);
    } while (qty !== b.qtyDiminta);
    b.kelas = kelasBarisDraft(b.qtyLama, qty);
  } catch (err) {
    b.gagal = err.message;
  }
}

// - Diisi angka > 0 dan produk belum ada di form -> tambah
// - Diisi angka > 0 dan produk sudah ada         -> ubah
// - Dikosongkan / 0 dan produk sudah ada         -> hapus dari form
async function kirimQty(e, produkId, qty) {
  const baris = e.produk.find((p) => p.produk_id === produkId);
  if (qty > 0 && !baris) {
    const baru = await API.post(
      `${URL_ESTIMASI}/${e.id}/produk`,
      { produk_id: produkId, qty_marketing: qty },
      true,
    );
    e.produk.push(baru);
  } else if (qty > 0) {
    await API.put(
      `${URL_ESTIMASI}/produk/${baris.id}/marketing`,
      { qty_marketing: qty },
      true,
    );
    baris.qty_marketing = qty;
  } else if (baris) {
    await API.hapus(`${URL_ESTIMASI}/produk/${baris.id}`, true);
    e.produk = e.produk.filter((p) => p.id !== baris.id);
  }
}

// Tunggu semua angka tersimpan (yang gagal dicoba sekali lagi).
// Hasilnya jumlah baris yang tetap gagal
async function tungguTersimpan() {
  mulaiMemuat();
  try {
    await Promise.all(barisDraft.value.map((b) => b.proses));
    await Promise.all(
      barisDraft.value.filter((b) => b.gagal).map((b) => simpanQty(b)),
    );
  } finally {
    selesaiMemuat();
  }
  return barisDraft.value.filter((b) => b.gagal).length;
}

// Tab ditutup saat masih ada angka yang belum tersimpan: browser bertanya dulu
function cegahTutup(e) {
  if (barisDraft.value.some((b) => b.proses || b.gagal)) e.preventDefault();
}

// Saat DIKIRIM / DIGANTIKAN: semua produk brand + hasil PPIC. Yang tidak diisi: 0
const KOLOM_TERKIRIM = [
  "Kode produk",
  "Nama produk",
  "Estimasi",
  "Rakit minggu depan",
  "Rakit minggu ini",
  "Status PPIC",
  "Keterangan",
];

const barisTerkirim = computed(() => {
  const e = estimasiAktif.value;
  const adaRevisi = e.revisi_ke > 0;
  // Produk di form yang sudah pindah ke brand lain tetap ikut, di paling bawah
  const pindahBrand = e.produk
    .filter((p) => !semuaProduk.value.some((x) => x.id === p.produk_id))
    .map((p) => ({ ...p, id: p.produk_id }));

  return [...semuaProduk.value, ...pindahBrand].map((produk) => {
    const p = e.produk.find((x) => x.produk_id === produk.id); // undefined = tidak ada di form
    const qty = Number(p?.qty_marketing) || 0; // 0 = tidak diisi marketing
    const qtyLama = adaRevisi ? qtySebelumnya.value[produk.id] : undefined;
    const berubah = qtyLama !== undefined && Number(qtyLama) !== qty;

    let kelas = p ? "" : "baris-kosong";
    let tanda = null; // { teks, kelas } di bawah nama produk
    if (adaRevisi && qtyLama === undefined && qty > 0) {
      kelas = "baris-baru";
      tanda = { teks: "Produk baru pada revisi ini", kelas: "baru" };
    } else if (berubah && qty === 0) {
      kelas = "baris-dihapus";
      tanda = { teks: "Dihapus pada revisi ini", kelas: "dihapus" };
    } else if (berubah) kelas = "baris-berubah";

    return {
      produk,
      p,
      qty,
      kelas,
      tanda,
      sebelumnya: berubah ? `Sebelumnya: ${qtyLama}` : "",
    };
  });
});

// ========== KIRIM KE PPIC ==========
async function kirimEstimasi() {
  const e = estimasiAktif.value;
  const jumlahGagal = await tungguTersimpan();
  if (jumlahGagal > 0) {
    tampilkanPesan(
      `${jumlahGagal} angka belum tersimpan, estimasi belum dikirim. Periksa baris yang bertanda merah.`,
      "error",
    );
    return;
  }
  if (jumlahProdukTerisi.value === 0) {
    tampilkanPesan(
      "Isi estimasi minimal satu produk sebelum mengirim",
      "error",
    );
    return;
  }
  const teks =
    e.revisi_ke > 0
      ? "Kirim revisi ke PPIC? Form sebelumnya akan otomatis tidak berlaku, dan revisi ini tidak bisa diubah lagi."
      : "Kirim estimasi ke PPIC? Setelah dikirim, estimasi tidak bisa diubah lagi.";
  if (!(await konfirmasi(teks, "Ya, kirim"))) return;
  try {
    // Baris berisi 0 (misalnya salinan dari revisi) dibuang dulu supaya tidak ikut terkirim
    for (const p of e.produk.filter((p) => Number(p.qty_marketing) === 0)) {
      await API.hapus(`${URL_ESTIMASI}/produk/${p.id}`);
    }
    await API.put(`${URL_ESTIMASI}/${e.id}/kirim`);
    tampilkanPesan("Estimasi berhasil dikirim ke PPIC");
    await bukaDetail(e.id);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== BUAT REVISI (form yang sudah dikirim) ==========
function bukaModalRevisi() {
  alasanRevisi.value = "";
  modalRevisi.value.showModal();
}

async function simpanRevisi() {
  const alasan = alasanRevisi.value.trim();
  if (!alasan) {
    tampilkanPesan("Isi alasan revisi dulu", "error");
    return;
  }
  try {
    const baru = await API.post(
      `${URL_ESTIMASI}/${estimasiAktif.value.id}/revisi`,
      { alasan_revisi: alasan },
    );
    modalRevisi.value.close();
    tampilkanPesan(
      baru.peringatan
        ? `Revisi ${baru.no_order} dibuat. Perhatian: ${baru.peringatan}`
        : `Revisi ${baru.no_order} dibuat. Ubah isinya, lalu kirim ke PPIC.`,
    );
    await bukaDetail(baru.id);
  } catch (err) {
    modalRevisi.value.close();
    tampilkanPesan(err.message, "error");
  }
}

onMounted(() => {
  muatData();
  window.addEventListener("beforeunload", cegahTutup);
});
onUnmounted(() => window.removeEventListener("beforeunload", cegahTutup));
</script>

<template>
  <NavAtas :rincian="brand?.nama_brand" />
  <main class="lebar">
    <div class="kartu">
      <!-- ===== TAMPILAN 1: DAFTAR ESTIMASI BRAND INI ===== -->
      <section id="tampilan-daftar" :hidden="!!estimasiAktif">
        <!-- Satu baris: link kembali, filter, tombol buat -->
        <div class="baris-filter">
          <a href="/pages/form-estimasi.html" class="link-kembali"
            >‹ Semua brand</a
          >
          <select id="filter-periode" v-model="filterPeriode">
            <option value="4minggu">4 minggu</option>
            <option value="semua">Semua periode</option>
          </select>
          <select id="filter-status" v-model="filterStatus">
            <option value="">Semua</option>
            <option value="draft">Draft</option>
            <option value="dikirim">Dikirim</option>
            <option value="digantikan">Riwayat Revisi</option>
          </select>
          <button id="tombol-buat" @click="bukaModalBuat">
            + Buat Estimasi
          </button>
        </div>

        <div v-if="brand" id="daftar-estimasi">
          <p v-if="hasil.length === 0" class="kosong">Belum ada estimasi</p>
          <div
            v-for="e in hasil"
            :key="e.id"
            :class="[
              'kartu-data',
              'kartu-estimasi',
              { digantikan: e.status === 'digantikan' },
            ]"
            @click="bukaDetail(e.id)"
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
              <!-- Kanan kartu: status (+ Hapus kalau draft) -->
              <div class="aksi-kartu">
                <LencanaStatus :estimasi="e" /><button
                  v-if="e.status === 'draft'"
                  type="button"
                  class="tombol-hapus"
                  @click.stop="hapusEstimasi(e)"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===== TAMPILAN 2: DETAIL SATU ESTIMASI ===== -->
      <section
        v-if="estimasiAktif"
        id="tampilan-detail"
        :class="{ 'detail-draft': estimasiAktif.status === 'draft' }"
      >
        <a href="#" class="link-kembali" @click.prevent="kembaliKeDaftar"
          >‹ Kembali ke daftar</a
        >

        <div class="kartu-data">
          <div class="kepala-kartu">
            <div>
              <div class="subjudul-kartu">
                {{ estimasiAktif.no_order
                }}<span v-if="estimasiAktif.revisi_ke > 0" class="teks-revisi">
                  · Revisi ke-{{ estimasiAktif.revisi_ke }}</span
                >
              </div>
              <div class="judul-kartu">
                Periode
                {{
                  formatPeriode(
                    estimasiAktif.periode,
                    estimasiAktif.periode_selesai,
                  )
                }}
              </div>
            </div>
            <div class="aksi-kartu">
              <LencanaStatus :estimasi="estimasiAktif" />
              <button
                id="tombol-kirim"
                :hidden="estimasiAktif.status !== 'draft'"
                @click="kirimEstimasi"
              >
                Kirim ke PPIC
              </button>
              <button
                id="tombol-revisi"
                class="tombol-garis"
                :hidden="estimasiAktif.status !== 'dikirim'"
                @click="bukaModalRevisi"
              >
                Buat Revisi
              </button>
            </div>
          </div>

          <!-- Alasan revisi / catatan digantikan -->
          <div
            v-if="estimasiAktif.status === 'digantikan'"
            class="catatan-revisi abu"
          >
            Form ini sudah digantikan oleh revisi dan tidak berlaku lagi.
          </div>
          <div v-else-if="estimasiAktif.revisi_ke > 0" class="catatan-revisi">
            Alasan revisi: {{ estimasiAktif.alasan_revisi || "-" }}
          </div>

          <!-- Waktu dikirim / diterima baru tampil kalau sudah terjadi -->
          <div id="detail-info" class="spek-grid">
            <KotakSpek label="Jumlah produk" :nilai="jumlahProdukTerisi" />
            <KotakSpek
              v-if="estimasiAktif.dikirim_pada"
              label="Dikirim pada"
              :nilai="formatWaktu(estimasiAktif.dikirim_pada)"
            />
            <KotakSpek
              v-if="estimasiAktif.diterima_pada"
              label="Diterima PPIC"
              :nilai="formatWaktu(estimasiAktif.diterima_pada)"
            />
          </div>

          <div class="bagian-item">
            <div class="gulir-tabel">
              <!-- Saat draft: semua produk brand, marketing tinggal isi angka -->
              <table
                v-if="estimasiAktif.status === 'draft'"
                class="tabel-item tabel-draft"
              >
                <thead id="kepala-tabel-detail">
                  <tr>
                    <th>Kode produk</th>
                    <th>Nama produk</th>
                    <th>Estimasi</th>
                  </tr>
                </thead>
                <tbody id="tabel-detail">
                  <tr v-if="barisDraft.length === 0">
                    <td colspan="3" class="kosong">
                      Brand ini belum punya produk. Tambahkan dulu di halaman
                      Produk.
                    </td>
                  </tr>
                  <tr
                    v-for="b in barisDraft"
                    :key="b.produk.id"
                    :class="b.kelas"
                  >
                    <td class="kode-item">{{ b.produk.kode_produk || "-" }}</td>
                    <td>{{ b.produk.nama_produk }}</td>
                    <!-- Kosong = tidak ada estimasi. Tersimpan saat kursor keluar -->
                    <td>
                      <input
                        v-model="b.nilai"
                        type="number"
                        min="0"
                        :class="['input-qty', { gagal: b.gagal }]"
                        @change="simpanQty(b)"
                        @keydown="pindahQty($event, b)"
                      />
                      <a
                        v-if="b.gagal"
                        href="#"
                        class="qty-gagal"
                        :title="b.gagal"
                        @click.prevent="simpanQty(b)"
                        >Gagal, coba lagi</a
                      >
                      <div v-if="b.sebelumnya" class="qty-sebelumnya">
                        {{ b.sebelumnya }}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>

              <!-- Saat dikirim / digantikan: semua produk brand + hasil PPIC -->
              <table v-else class="tabel-item">
                <thead id="kepala-tabel-detail">
                  <tr>
                    <th v-for="k in KOLOM_TERKIRIM" :key="k">{{ k }}</th>
                  </tr>
                </thead>
                <tbody id="tabel-detail">
                  <tr v-if="barisTerkirim.length === 0">
                    <td :colspan="KOLOM_TERKIRIM.length" class="kosong">
                      Brand ini belum punya produk.
                    </td>
                  </tr>
                  <tr
                    v-for="b in barisTerkirim"
                    :key="b.produk.id"
                    :class="b.kelas"
                  >
                    <td class="kode-item">{{ b.produk.kode_produk || "-" }}</td>
                    <td>
                      {{ b.produk.nama_produk
                      }}<span
                        v-if="b.tanda"
                        :class="['tanda-perubahan', b.tanda.kelas]"
                        >{{ b.tanda.teks }}</span
                      >
                    </td>
                    <td>
                      {{ b.qty }}
                      <div v-if="b.sebelumnya" class="qty-sebelumnya">
                        {{ b.sebelumnya }}
                      </div>
                    </td>
                    <td>{{ b.p?.rakit_minggu_depan ?? 0 }}</td>
                    <td>{{ b.p?.rakit_sisa_minggu_ini ?? 0 }}</td>
                    <td :class="b.p && `ppic-${b.p.status_ppic}`">
                      {{ b.p?.status_ppic || "-" }}
                    </td>
                    <td>{{ b.p?.keterangan || "-" }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  </main>

  <!-- Pop up buat estimasi baru (brand otomatis dari kartu) -->
  <dialog ref="modalBuat" class="modal">
    <form @submit.prevent="simpanEstimasiBaru">
      <h3>
        {{ brand ? `Buat Estimasi ${brand.nama_brand}` : "Buat Estimasi Baru" }}
      </h3>
      <div class="field">
        <label for="buat-periode">Awal periode *</label>
        <input
          id="buat-periode"
          v-model="isianBuat.periode"
          type="date"
          required
        />
      </div>
      <div class="field">
        <label for="buat-periode-selesai">Akhir periode *</label>
        <input
          id="buat-periode-selesai"
          v-model="isianBuat.periode_selesai"
          type="date"
          required
        />
      </div>
      <div class="modal-aksi">
        <button
          type="button"
          class="sekunder tombol-batal"
          @click="modalBuat.close()"
        >
          Batal
        </button>
        <button type="submit">Buat</button>
      </div>
    </form>
  </dialog>

  <!-- Pop up buat revisi -->
  <dialog ref="modalRevisi" class="modal">
    <form @submit.prevent="simpanRevisi">
      <h3>Buat Revisi</h3>
      <p class="teks-modal">
        Isi form ini akan disalin menjadi draft baru. Setelah revisi dikirim,
        form ini otomatis tidak berlaku lagi.
      </p>
      <div class="field">
        <label for="alasan-revisi">Alasan revisi *</label>
        <textarea
          id="alasan-revisi"
          v-model="alasanRevisi"
          rows="3"
          required
        ></textarea>
      </div>
      <div class="modal-aksi">
        <button
          type="button"
          class="sekunder tombol-batal"
          @click="modalRevisi.close()"
        >
          Batal
        </button>
        <button type="submit">Buat Revisi</button>
      </div>
    </form>
  </dialog>
</template>
