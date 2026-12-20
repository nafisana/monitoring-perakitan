<!-- Halaman Kebutuhan: kebutuhan item dari satu estimasi yang sudah dikirim -->
<script setup>
import { computed, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import KotakSpek from "../../components/KotakSpek.vue";
import { API } from "../../api.js";
import { tampilkanPesan } from "../../utils/pesan.js";
import { formatAngka, formatPeriode } from "../../utils/format.js";

const URL_ESTIMASI = "/api/form-estimasi";
const URL_KEBUTUHAN = "/api/kebutuhan";
const URL_BRAND = "/api/brand";

const semuaEstimasi = ref([]); // hanya yang sudah dikirim
const semuaBrand = ref(null); // null = belum dimuat
const daftarEstimasi = ref(null); // pilihan estimasi sesuai brand
const dataKebutuhan = ref(null); // hasil /api/kebutuhan/:id
const pilihBrand = ref("");
const pilihEstimasi = ref("");
const kataCari = ref("");

// ========== 1. AMBIL DAFTAR ESTIMASI ==========
async function muatEstimasi() {
  try {
    const [semua, daftarBrand] = await Promise.all([
      API.get(URL_ESTIMASI),
      API.get(URL_BRAND),
    ]);
    semuaBrand.value = daftarBrand;
    pilihBrand.value = "";
    semuaEstimasi.value = semua
      .filter((e) => e.status === "dikirim")
      .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));
    isiPilihanEstimasi();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Isi pilihan estimasi sesuai brand yang dipilih (terbaru di atas)
function isiPilihanEstimasi() {
  const brandId = pilihBrand.value;
  daftarEstimasi.value = semuaEstimasi.value.filter(
    (e) => !brandId || e.brand_id === Number(brandId),
  );
  pilihEstimasi.value = daftarEstimasi.value.length
    ? daftarEstimasi.value[0].id
    : "";
  muatKebutuhan();
}

// ========== 2. AMBIL KEBUTUHAN SATU ESTIMASI ==========
async function muatKebutuhan() {
  let hasil = [];
  if (pilihEstimasi.value) {
    try {
      hasil = await API.get(`${URL_KEBUTUHAN}/${pilihEstimasi.value}`);
    } catch (err) {
      tampilkanPesan(err.message, "error");
    }
  }
  dataKebutuhan.value = hasil;
}

// ========== 3. TAMPILKAN TABEL ==========
const hasil = computed(() => {
  const kata = kataCari.value.trim().toUpperCase();
  return (dataKebutuhan.value || []).filter((k) =>
    `${k.kode_item} ${k.nama_item || ""}`.toUpperCase().includes(kata),
  );
});

// Estimasi yang sedang dipilih (untuk kotak info)
const estimasiDipilih = computed(() =>
  semuaEstimasi.value.find((x) => x.id === Number(pilihEstimasi.value)),
);

onMounted(muatEstimasi);
</script>

<template>
  <NavAtas />
  <main class="lebar">
    <div class="kartu">
      <div class="kepala-daftar">
        <h1>Kebutuhan</h1>
        <span id="jumlah-item" class="info-jumlah"
          >{{ hasil.length }} item</span
        >
      </div>

      <div class="baris-filter">
        <select
          id="pilih-brand"
          v-model="pilihBrand"
          @change="isiPilihanEstimasi"
        >
          <template v-if="semuaBrand">
            <option value="">Semua brand</option>
            <option v-for="b in semuaBrand" :key="b.id" :value="String(b.id)">
              {{ b.nama_brand }}
            </option>
          </template>
        </select>
        <select
          id="pilih-estimasi"
          v-model="pilihEstimasi"
          @change="muatKebutuhan"
        >
          <template v-if="daftarEstimasi">
            <option v-if="daftarEstimasi.length === 0" value="">
              Tidak ada estimasi dikirim
            </option>
            <option v-for="e in daftarEstimasi" :key="e.id" :value="e.id">
              {{ e.nama_brand }} · {{ formatPeriode(e.periode) }} ·
              {{ e.no_order }}
            </option>
          </template>
        </select>
        <input
          v-model="kataCari"
          type="search"
          id="cari-item"
          placeholder="Cari kode atau nama item..."
          autocomplete="off"
        />
      </div>

      <div class="kartu-data">
        <div id="info-kebutuhan" class="spek-grid">
          <template v-if="dataKebutuhan">
            <KotakSpek
              label="Estimasi"
              :nilai="estimasiDipilih ? estimasiDipilih.no_order : '-'"
            />
            <KotakSpek
              label="Periode"
              :nilai="
                estimasiDipilih ? formatPeriode(estimasiDipilih.periode) : '-'
              "
            />
          </template>
        </div>

        <div class="gulir-tabel">
          <table class="tabel-item tabel-kebutuhan">
            <thead>
              <tr>
                <th>Kode item</th>
                <th>Nama item</th>
                <th>KEBUTUHAN CASING</th>
                <th>KEB minggu ini</th>
              </tr>
            </thead>
            <tbody v-if="dataKebutuhan" id="tabel-kebutuhan">
              <tr v-if="hasil.length === 0">
                <td colspan="4" class="kosong">
                  {{
                    pilihEstimasi
                      ? "Item tidak ditemukan"
                      : "Pilih estimasi yang sudah dikirim"
                  }}
                </td>
              </tr>
              <tr v-for="k in hasil" :key="k.item_id">
                <td class="kode-item">{{ k.kode_item }}</td>
                <td>{{ k.nama_item || "-" }}</td>
                <td>{{ formatAngka(k.keb_eo) }}</td>
                <td>{{ formatAngka(k.keb_minggu_ini) }}</td>
              </tr>
            </tbody>
            <tbody v-else id="tabel-kebutuhan"></tbody>
          </table>
        </div>
      </div>
    </div>
  </main>
</template>
