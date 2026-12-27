<!-- Halaman Perakitan per brand: 5 tab, nama brand di bar atas -->
<script setup>
import { onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import TabEstimasi from "./TabEstimasi.vue";
import TabKeluarMasuk from "./TabKeluarMasuk.vue";
import TabStok from "./TabStok.vue";
import TabKekurangan from "./TabKekurangan.vue";
import TabPoMesin from "./TabPoMesin.vue";
import { API } from "../../api.js";
import { tampilkanPesan } from "../../utils/pesan.js";

// Brand diambil dari alamat halaman, contoh: perakitan-brand.html?brand=1
const BRAND_ID = Number(new URLSearchParams(location.search).get("brand"));

const DAFTAR_TAB = [
  { nama: "estimasi", label: "Estimasi Order" },
  { nama: "keluar-masuk", label: "Keluar Masuk Casing" },
  { nama: "stok", label: "Stok Casing" },
  { nama: "kekurangan", label: "Kekurangan Casing" },
  { nama: "po-mesin", label: "PO Mesin" },
];

const brand = ref(null);
const tabAktif = ref("");
const tabEstimasi = ref(null);
const tabStok = ref(null);
const tabKekurangan = ref(null);
const tabPoMesin = ref(null);

// ========== 1. NAMA BRAND (di bar atas) ==========
async function muatBrand() {
  try {
    const semuaBrand = await API.get("/api/brand");
    const b = semuaBrand.find((x) => x.id === BRAND_ID);
    if (!b) {
      tampilkanPesan("Brand tidak ditemukan", "error");
      return;
    }
    brand.value = b;
    document.title = `Perakitan · ${b.nama_brand}`;
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== 2. PINDAH TAB ==========
// Tab yang dibuka diingat di alamat (#stok), jadi tetap sama saat reload
function bukaTab(nama) {
  tabAktif.value = nama;
  history.replaceState(null, "", `#${nama}`);
}

async function pilihTab(nama) {
  // Pindah tab saat ada SO belum disimpan: tanya dulu
  if (nama !== "stok" && !(await tabStok.value.lepasSO())) return;
  // Isian Estimasi Order yang masih disimpan ditunggu dulu
  if (tabAktif.value === "estimasi") await tabEstimasi.value.tungguTersimpan();
  bukaTab(nama);
  // Muat ulang supaya stok terbaru ikut terhitung
  if (nama === "stok") tabStok.value.muatStok();
  if (nama === "kekurangan") tabKekurangan.value.muatKekurangan();
  if (nama === "po-mesin") tabPoMesin.value.muatPeriode();
}

bukaTab(location.hash.slice(1) || "estimasi");
onMounted(muatBrand);
</script>

<template>
  <NavAtas :rincian="brand?.nama_brand" />
  <main class="lebar">
    <div class="kartu">
      <a href="/pages/perakitan.html" class="link-kembali">‹ Semua brand</a>

      <!-- Tombol tab -->
      <div class="tab-bar">
        <button
          v-for="t in DAFTAR_TAB"
          :key="t.nama"
          type="button"
          :class="['tab', { aktif: tabAktif === t.nama }]"
          :data-tab="t.nama"
          @click="pilihTab(t.nama)"
        >
          {{ t.label }}
        </button>
      </div>

      <TabEstimasi
        ref="tabEstimasi"
        :brand-id="BRAND_ID"
        :aktif="tabAktif === 'estimasi'"
      />
      <TabKeluarMasuk
        :brand-id="BRAND_ID"
        :aktif="tabAktif === 'keluar-masuk'"
      />
      <TabStok
        ref="tabStok"
        :brand-id="BRAND_ID"
        :aktif="tabAktif === 'stok'"
      />
      <TabKekurangan
        ref="tabKekurangan"
        :brand-id="BRAND_ID"
        :aktif="tabAktif === 'kekurangan'"
      />
      <TabPoMesin
        ref="tabPoMesin"
        :brand-id="BRAND_ID"
        :aktif="tabAktif === 'po-mesin'"
      />
    </div>
  </main>
</template>
