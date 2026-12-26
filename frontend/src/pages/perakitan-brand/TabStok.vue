<!-- Tab Stok Casing: stok saat ini (lihat saja) + halaman Input SO -->
<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";
import {
  formatAngka,
  formatTanggal,
  hariIni,
  keSenin,
  tambahHari,
} from "../../utils/format.js";

const props = defineProps({
  brandId: { type: Number, required: true },
  aktif: { type: Boolean, default: false },
});

const URL_STOK = "/api/stok";
const URL_STOK_SO = "/api/stok/so";

const dataStok = ref(null); // null = belum dimuat
const soTerakhir = ref(null); // "YYYY-MM-DD" atau null
const stokCari = ref("");
const bagianSO = ref(false); // true = halaman Input SO yang tampil
const dataSO = ref([]);
const soDiubah = ref(new Set()); // item_id yang angkanya diubah tapi belum disimpan
const soCari = ref("");

// Tanggal input SO bisa dipilih (biasanya Selasa, kadang Rabu), dalam minggu berjalan.
// Yang disimpan = sehari sebelum tanggal input: semua transaksi s/d hari itu
// sudah termasuk di angka SO, transaksi mulai hari input tetap dihitung.
const soTanggal = ref("");
const soMin = ref("");
const soMax = ref("");
const tanggalPotong = () =>
  soTanggal.value ? tambahHari(soTanggal.value, -1) : null;

const cocokCari = (r, kata) =>
  `${r.kode_item} ${r.nama_item || ""}`.toUpperCase().includes(kata);

// ========== 1. STOK SAAT INI ==========
async function muatStok() {
  try {
    const hasil = await API.get(`${URL_STOK}?brand_id=${props.brandId}`);
    dataStok.value = hasil.items;
    soTerakhir.value = hasil.tanggal_so_terakhir;
  } catch (err) {
    dataStok.value = [];
    tampilkanPesan(err.message, "error");
  }
}

// Tanggal SO terakhir ditulis di bawah judul kolom Stok casing (hari input SO)
const teksKolomSO = computed(() =>
  soTerakhir.value
    ? `(SO ${formatTanggal(tambahHari(soTerakhir.value, 1))}, pcs)`
    : "(pcs)",
);

const hasilStok = computed(() => {
  const kata = stokCari.value.trim().toUpperCase();
  return dataStok.value.filter((s) => cocokCari(s, kata));
});

// ========== 2. HALAMAN INPUT SO ==========
function bukaInputSO() {
  // Pilihan tanggal: Senin–Sabtu minggu ini, usulan awal Selasa
  const senin = keSenin(hariIni());
  soMin.value = senin;
  soMax.value = tambahHari(senin, 5);
  soTanggal.value = tambahHari(senin, 1);
  soCari.value = "";
  bagianSO.value = true;
  muatFormSO();
}

async function muatFormSO() {
  let hasil = [];
  soDiubah.value = new Set();
  if (soTanggal.value) {
    try {
      hasil = await API.get(
        `${URL_STOK_SO}?brand_id=${props.brandId}&tanggal=${tanggalPotong()}`,
      );
    } catch (err) {
      tampilkanPesan(err.message, "error");
    }
  }
  // Simpan angka awal supaya tahu baris mana yang diubah
  dataSO.value = hasil.map((r) => ({
    ...r,
    isiBox: r.so_packing ?? "",
    isiEcer: r.so_ecer ?? "",
    awalBox: r.so_packing,
    awalEcer: r.so_ecer,
    diubah: false,
  }));
}

function catatSO(r) {
  r.so_packing = r.isiBox === "" ? null : Number(r.isiBox);
  r.so_ecer = r.isiEcer === "" ? null : Number(r.isiEcer);
  const berubah = r.so_packing !== r.awalBox || r.so_ecer !== r.awalEcer;
  if (berubah) soDiubah.value.add(r.item_id);
  else soDiubah.value.delete(r.item_id);
  r.diubah = berubah; // warna baris tetap sampai form SO dimuat ulang
}

// Pencarian hanya menyembunyikan baris; angka yang sudah diisi tetap ikut disimpan
const kataSO = computed(() => soCari.value.trim().toUpperCase());

// Tanya dulu sebelum meninggalkan halaman Input SO kalau ada yang belum disimpan
async function bolehTinggalkanSO() {
  if (soDiubah.value.size === 0) return true;
  return konfirmasi(
    `${soDiubah.value.size} item belum disimpan. Tinggalkan tanpa menyimpan?`,
  );
}

// Dipanggil halaman induk sebelum pindah tab
async function lepasSO() {
  if (soDiubah.value.size === 0) return true;
  if (!(await bolehTinggalkanSO())) return false;
  soDiubah.value = new Set();
  return true;
}

// Enter = pindah ke kotak di bawahnya (kolom yang sama)
function enterSO(event) {
  const kolom = event.target.dataset.kolom;
  let tr = event.target.closest("tr").nextElementSibling;
  while (tr && tr.hidden) tr = tr.nextElementSibling;
  if (tr) tr.querySelector(`input[data-kolom="${kolom}"]`).focus();
}

async function gantiTanggalSO() {
  if (await bolehTinggalkanSO()) muatFormSO();
}

async function kembaliDariSO() {
  if (!(await bolehTinggalkanSO())) return;
  soDiubah.value = new Set();
  bagianSO.value = false;
}

async function simpanSO() {
  if (!soTanggal.value) {
    tampilkanPesan("Tanggal input SO wajib diisi", "error");
    return;
  }
  // SO baru menggantikan SO lama sepenuhnya: item yang kosong disimpan 0
  const kosong = dataSO.value.filter(
    (r) => r.so_packing === null && r.so_ecer === null,
  ).length;
  if (
    kosong > 0 &&
    !(await konfirmasi(
      `${kosong} item belum diisi dan akan disimpan sebagai 0. Simpan?`,
    ))
  )
    return;
  const baris = dataSO.value.map((r) => ({
    item_id: r.item_id,
    so_packing: r.so_packing || 0,
    so_ecer: r.so_ecer || 0,
  }));

  try {
    await API.put(URL_STOK_SO, {
      brand_id: props.brandId,
      tanggal_so: tanggalPotong(),
      baris,
    });
    soDiubah.value = new Set();
    tampilkanPesan("SO disimpan");
    bagianSO.value = false;
    muatStok();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Menutup / memuat ulang halaman saat ada SO belum disimpan: peringatan browser
function cegahTutup(e) {
  if (soDiubah.value.size > 0) e.preventDefault();
}

onMounted(() => {
  window.addEventListener("beforeunload", cegahTutup);
  muatStok();
});
onBeforeUnmount(() => window.removeEventListener("beforeunload", cegahTutup));

defineExpose({ muatStok, lepasSO });
</script>

<template>
  <section id="tab-stok" :class="['isi-tab', { aktif }]">
    <!-- Tampilan 1: stok saat ini (lihat saja) -->
    <div id="stok-lihat" :hidden="bagianSO">
      <div class="baris-filter">
        <input
          v-model="stokCari"
          type="search"
          id="stok-cari"
          placeholder="Cari kode atau nama item..."
          autocomplete="off"
        />
        <button type="button" id="stok-input-so" @click="bukaInputSO">
          Input SO
        </button>
      </div>

      <div class="tabel-beku">
        <div class="gulir-tabel">
          <table class="tabel-item tabel-stok">
            <thead>
              <tr>
                <th>Kode item</th>
                <th>Nama item</th>
                <th>Isi packing<span class="sub-th">(pcs)</span></th>
                <th>
                  Stok casing<span id="stok-th-so" class="sub-th">{{
                    teksKolomSO
                  }}</span>
                </th>
                <th>Penerimaan<span class="sub-th">(pcs)</span></th>
                <th>Penggunaan<span class="sub-th">(pcs)</span></th>
                <th>Stok saat ini<span class="sub-th">(pcs)</span></th>
              </tr>
            </thead>
            <tbody v-if="dataStok" id="stok-tabel">
              <tr v-if="hasilStok.length === 0">
                <td colspan="7" class="kosong">
                  {{
                    dataStok.length
                      ? "Item tidak ditemukan"
                      : "Belum ada item. Pastikan produk brand ini sudah punya komposisi."
                  }}
                </td>
              </tr>
              <tr v-for="s in hasilStok" :key="s.item_id">
                <td class="kode-item">{{ s.kode_item }}</td>
                <td>{{ s.nama_item || "-" }}</td>
                <td>{{ formatAngka(s.isi_packing) }}</td>
                <td>{{ formatAngka(s.so_pcs) }}</td>
                <td>{{ formatAngka(s.terima) }}</td>
                <td>{{ formatAngka(s.pakai) }}</td>
                <td :class="s.stok_pcs < 0 ? 'tebal minus' : 'tebal'">
                  {{ formatAngka(s.stok_pcs) }}
                </td>
              </tr>
            </tbody>
            <tbody v-else id="stok-tabel"></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Tampilan 2: input SO (satu halaman penuh) -->
    <div id="stok-so" :hidden="!bagianSO">
      <div class="baris-filter so-atas">
        <button
          type="button"
          id="so-kembali"
          class="link-kembali"
          @click="kembaliDariSO"
        >
          &lsaquo; Kembali
        </button>
        <label class="so-label"
          >Tanggal input SO
          <input
            v-model="soTanggal"
            type="date"
            id="so-tanggal"
            :min="soMin"
            :max="soMax"
            @change="gantiTanggalSO"
        /></label>
        <input
          v-model="soCari"
          type="search"
          id="so-cari"
          placeholder="Cari kode atau nama item..."
          autocomplete="off"
        />
        <!-- Penanda "belum disimpan" di samping tombol Simpan SO -->
        <span class="so-belum" :hidden="soDiubah.size === 0"
          >{{ soDiubah.size }} item belum disimpan</span
        >
        <button type="button" class="so-simpan" @click="simpanSO">
          Simpan SO
        </button>
      </div>

      <div class="tabel-beku">
        <div class="gulir-tabel">
          <table class="tabel-item tabel-so">
            <thead>
              <tr>
                <th>Kode item</th>
                <th>Nama item</th>
                <th>Isi packing<span class="sub-th">(pcs)</span></th>
                <th>Stok casing<span class="sub-th">(box/ktg/kardus)</span></th>
                <th>Stok casing ecer<span class="sub-th">(pcs)</span></th>
              </tr>
            </thead>
            <tbody id="so-tabel">
              <tr
                v-for="r in dataSO"
                :key="r.item_id"
                :class="{ diubah: r.diubah }"
                :hidden="!cocokCari(r, kataSO)"
              >
                <td class="kode-item">{{ r.kode_item }}</td>
                <td>{{ r.nama_item || "-" }}</td>
                <td>{{ formatAngka(r.isi_packing) }}</td>
                <td>
                  <input
                    v-model="r.isiBox"
                    type="number"
                    min="0"
                    class="input-so"
                    data-kolom="box"
                    @input="catatSO(r)"
                    @keydown.enter.prevent="enterSO"
                  />
                </td>
                <td>
                  <input
                    v-model="r.isiEcer"
                    type="number"
                    min="0"
                    class="input-so"
                    data-kolom="ecer"
                    @input="catatSO(r)"
                    @keydown.enter.prevent="enterSO"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
