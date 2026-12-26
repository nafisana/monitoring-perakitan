<!-- Halaman Perakitan per brand: judul brand + 5 tab -->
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
const tabStok = ref(null);
const tabKekurangan = ref(null);

// ========== 1. JUDUL BRAND ==========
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
function bukaTab(nama) {
  tabAktif.value = nama;
  history.replaceState(null, "", `#${nama}`);
}

async function pilihTab(nama) {
  // Pindah tab saat ada SO belum disimpan: tanya dulu
  if (nama !== "stok" && !(await tabStok.value.lepasSO())) return;
  bukaTab(nama);
  // Muat ulang supaya stok terbaru ikut terhitung
  if (nama === "stok") tabStok.value.muatStok();
  if (nama === "kekurangan") tabKekurangan.value.muatKekurangan();
}

bukaTab(location.hash.slice(1) || "estimasi");
onMounted(muatBrand);
</script>

<template>
  <NavAtas />
  <main class="lebar">
    <div class="kartu">
      <!-- Judul: nama brand -->
      <a href="/pages/perakitan.html" class="link-kembali">‹ Semua brand</a>
      <div class="kepala-daftar">
        <h1 id="judul-brand">{{ brand ? brand.nama_brand : "..." }}</h1>
      </div>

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

      <TabEstimasi :brand-id="BRAND_ID" :aktif="tabAktif === 'estimasi'" />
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
      <TabPoMesin :aktif="tabAktif === 'po-mesin'" />
    </div>
  </main>
</template>
