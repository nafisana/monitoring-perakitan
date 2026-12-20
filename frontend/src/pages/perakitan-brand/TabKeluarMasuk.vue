<!-- Tab Keluar Masuk Casing: input penerimaan / penggunaan per hari per shift -->
<script setup>
import { computed, onMounted, ref } from "vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";
import {
  formatPeriode,
  hariIni,
  keSenin,
  tambahHari,
} from "../../utils/format.js";

const props = defineProps({
  brandId: { type: Number, required: true },
  aktif: { type: Boolean, default: false },
});

const URL_KM_ITEM = "/api/stok"; // daftar item brand diambil dari sini
const URL_KM_MUTASI = "/api/stok/mutasi";
const KM_SHIFT = ["P", "S", "M"];
const KM_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const KM_HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const kmSenin = ref(keSenin(hariIni())); // Senin minggu yang sedang dibuka
const kmJenis = ref("terima"); // "terima" atau "pakai"
const kmItem = ref(null); // item brand ini (null = belum dimuat)
const kmNilai = ref({}); // isi sel dari server: kunci "itemId|tanggal|shift" -> qty
const kmDiubah = ref({}); // sel yang diubah tapi belum disimpan
const isian = ref({}); // isi kotak yang tampil
const kmCari = ref("");
const teksPeriode = ref("-");

// ========== FUNGSI BANTU ==========
// 6 tanggal Senin–Sabtu minggu yang dibuka
const tanggalMinggu = computed(() =>
  KM_HARI.map((_, i) => tambahHari(kmSenin.value, i)),
);

const kunciSel = (itemId, tanggal, shift) => `${itemId}|${tanggal}|${shift}`;

// "2026-12-14" -> "14 Desember"
const teksHari = (tgl) =>
  `${Number(tgl.slice(8, 10))} ${KM_BULAN[Number(tgl.slice(5, 7)) - 1]}`;

const namaJenis = computed(() =>
  kmJenis.value === "terima" ? "Penerimaan" : "Penggunaan",
);

function adaPerubahan() {
  return Object.keys(kmDiubah.value).length > 0;
}

// Enter = pindah ke kotak di bawahnya (kolom yang sama), seperti Excel
function pindahKeBawah(event) {
  const td = event.target.closest("td");
  const tr = td.parentElement.nextElementSibling;
  const bawah = tr && tr.cells[td.cellIndex]?.querySelector("input");
  if (bawah) {
    bawah.focus();
    bawah.select();
  }
}

// ========== 1. AMBIL DATA ==========
async function muatKeluarMasuk() {
  const tanggal = tanggalMinggu.value;
  teksPeriode.value = formatPeriode(kmSenin.value);
  try {
    const [stok, mutasi] = await Promise.all([
      API.get(`${URL_KM_ITEM}?brand_id=${props.brandId}`),
      API.get(
        `${URL_KM_MUTASI}?brand_id=${props.brandId}&jenis=${kmJenis.value}` +
          `&dari=${tanggal[0]}&sampai=${tanggal[5]}`,
      ),
    ]);
    const nilai = {};
    mutasi.forEach((m) => {
      nilai[kunciSel(m.item_id, m.tanggal, m.shift)] = m.qty;
    });
    kmNilai.value = nilai;
    kmDiubah.value = {};
    kmItem.value = stok.items;
  } catch (err) {
    kmItem.value = [];
    tampilkanPesan(err.message, "error");
  }

  // Isi kotak dari angka server (0 tampil kosong)
  const isi = {};
  kmItem.value.forEach((it) =>
    tanggal.forEach((tgl) =>
      KM_SHIFT.forEach((s) => {
        const k = kunciSel(it.item_id, tgl, s);
        const n = k in kmDiubah.value ? kmDiubah.value[k] : kmNilai.value[k];
        isi[k] = n ? n : "";
      }),
    ),
  );
  isian.value = isi;
}

// ========== 2. TAMPILKAN TABEL ==========
const hasil = computed(() => {
  const kata = kmCari.value.trim().toUpperCase();
  return (kmItem.value || []).filter((it) =>
    `${it.kode_item} ${it.nama_item || ""}`.toUpperCase().includes(kata),
  );
});

// Catat sel yang angkanya beda dari server
function catatSel(k, event) {
  const lama = Number(kmNilai.value[k]) || 0;
  const baru = Number(event.target.value) || 0;
  if (baru === lama) delete kmDiubah.value[k];
  else kmDiubah.value[k] = baru;
}

// Total satu item seminggu (tanpa titik ribuan)
function totalItem(it) {
  let total = 0;
  tanggalMinggu.value.forEach((tgl) =>
    KM_SHIFT.forEach((s) => {
      total += Number(isian.value[kunciSel(it.item_id, tgl, s)]) || 0;
    }),
  );
  return String(total);
}

// ========== 3. SIMPAN ==========
async function simpanKeluarMasuk() {
  if (!adaPerubahan()) {
    tampilkanPesan("Tidak ada perubahan untuk disimpan", "error");
    return;
  }
  const baris = Object.entries(kmDiubah.value).map(([k, qty]) => {
    const [item_id, tanggal, shift] = k.split("|");
    return { item_id: Number(item_id), tanggal, shift, qty };
  });
  try {
    await API.put(URL_KM_MUTASI, {
      brand_id: props.brandId,
      jenis: kmJenis.value,
      baris,
    });
    tampilkanPesan("Data disimpan");
    await muatKeluarMasuk();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Sebelum pindah minggu / jenis: tanya dulu kalau ada yang belum disimpan
async function bolehPindah() {
  if (!adaPerubahan()) return true;
  return konfirmasi(
    "Ada angka yang belum disimpan. Tinggalkan tanpa menyimpan?",
  );
}

async function geserMinggu(n) {
  if (!(await bolehPindah())) return;
  kmSenin.value = tambahHari(kmSenin.value, n * 7);
  muatKeluarMasuk();
}

async function pilihJenis(jenis) {
  if (jenis === kmJenis.value) return;
  if (!(await bolehPindah())) return;
  kmJenis.value = jenis;
  muatKeluarMasuk();
}

onMounted(muatKeluarMasuk);
</script>

<template>
  <!-- Tanda jelas sedang mengisi Penerimaan atau Penggunaan (lihat tab-keluar-masuk.css) -->
  <section
    id="tab-keluar-masuk"
    :class="[
      'isi-tab',
      {
        aktif,
        'km-mode-terima': kmJenis === 'terima',
        'km-mode-pakai': kmJenis === 'pakai',
      },
    ]"
  >
    <div class="baris-filter">
      <button
        type="button"
        id="km-minggu-lalu"
        class="sekunder"
        @click="geserMinggu(-1)"
      >
        ‹
      </button>
      <span id="km-periode" class="km-periode">{{ teksPeriode }}</span>
      <button
        type="button"
        id="km-minggu-depan"
        class="sekunder"
        @click="geserMinggu(1)"
      >
        ›
      </button>
      <div class="km-jenis">
        <button
          type="button"
          data-jenis="terima"
          :class="{ aktif: kmJenis === 'terima' }"
          @click="pilihJenis('terima')"
        >
          Penerimaan
        </button>
        <button
          type="button"
          data-jenis="pakai"
          :class="{ aktif: kmJenis === 'pakai' }"
          @click="pilihJenis('pakai')"
        >
          Penggunaan
        </button>
      </div>
      <input
        v-model="kmCari"
        type="search"
        id="km-cari"
        placeholder="Cari kode atau nama item..."
        autocomplete="off"
      />
      <button type="button" id="km-simpan" @click="simpanKeluarMasuk">
        Simpan
      </button>
    </div>

    <div class="tabel-beku">
      <div class="gulir-tabel">
        <table class="tabel-item tabel-km">
          <!-- Kepala tabel: 2 baris (hari, lalu shift) -->
          <thead v-if="kmItem" id="km-kepala">
            <tr>
              <th rowspan="2" class="km-kode">Kode item</th>
              <th rowspan="2" class="km-nama">Nama item</th>
              <th
                v-for="tgl in tanggalMinggu"
                :key="tgl"
                colspan="3"
                class="km-hari awal-hari"
              >
                {{ teksHari(tgl) }}
              </th>
              <th rowspan="2" class="km-total awal-hari">
                Total {{ namaJenis.toLowerCase()
                }}<span class="sub-th">(pcs)</span>
              </th>
            </tr>
            <tr>
              <template v-for="tgl in tanggalMinggu" :key="tgl">
                <th
                  v-for="(s, j) in KM_SHIFT"
                  :key="s"
                  :class="j === 0 ? 'km-shift awal-hari' : 'km-shift'"
                >
                  {{ s }}
                </th>
              </template>
            </tr>
          </thead>
          <thead v-else id="km-kepala"></thead>

          <tbody v-if="kmItem" id="km-tabel">
            <tr v-if="hasil.length === 0">
              <td :colspan="2 + tanggalMinggu.length * 3 + 1" class="kosong">
                {{
                  kmItem.length
                    ? "Item tidak ditemukan"
                    : "Belum ada item. Pastikan produk brand ini sudah punya komposisi."
                }}
              </td>
            </tr>
            <tr v-for="it in hasil" :key="it.item_id">
              <td class="kode-item km-kode">{{ it.kode_item }}</td>
              <!-- Nama panjang terlihat saat kursor diarahkan -->
              <td class="km-nama" :title="it.nama_item || ''">
                {{ it.nama_item || "-" }}
              </td>
              <template v-for="tgl in tanggalMinggu" :key="tgl">
                <td
                  v-for="(s, j) in KM_SHIFT"
                  :key="s"
                  :class="j === 0 ? 'km-sel awal-hari' : 'km-sel'"
                >
                  <input
                    v-model="isian[kunciSel(it.item_id, tgl, s)]"
                    type="number"
                    min="0"
                    :class="[
                      'input-km',
                      { diubah: kunciSel(it.item_id, tgl, s) in kmDiubah },
                    ]"
                    @input="catatSel(kunciSel(it.item_id, tgl, s), $event)"
                    @keydown.enter.prevent="pindahKeBawah"
                  />
                </td>
              </template>
              <td class="km-total awal-hari">{{ totalItem(it) }}</td>
            </tr>
          </tbody>
          <tbody v-else id="km-tabel"></tbody>
        </table>
      </div>
    </div>
  </section>
</template>
