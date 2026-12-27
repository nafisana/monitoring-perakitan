<!-- Kerangka semua halaman: menu samping + bar atas (judul halaman, menu user) -->
<script setup>
import { inject, onBeforeUnmount, onMounted, ref, watchEffect } from "vue";
import { NAMA_PERAN, cariMenuAktif } from "../akses.js";
import MenuSamping from "./MenuSamping.vue";

// Tulisan tambahan setelah nama halaman, contoh: nama brand di "Perakitan / JSP T"
defineProps({ rincian: { type: String, default: "" } });

const user = inject("user");
const kotakTerbuka = ref(false);

// Judul di bar atas: "Database / Brand", "Perakitan", atau "Perakitan / JSP T"
const { induk, menu } = cariMenuAktif(location.pathname);
const judul = menu?.label ?? document.title;

// ========== MENU SAMPING ==========
// Selalu mulai tertutup, dan tertutup lagi setelah satu halaman dipilih.
// Layar lebar: menu mendorong halaman. Layar sempit: menu melayang (laci).
const layarSempit = matchMedia("(max-width: 900px)"); // sama dengan base.css
const laci = ref(layarSempit.matches);
const menuTerbuka = ref(false);

const sesuaikanLayar = () => (laci.value = layarSempit.matches);

// Kelas di body: isi halaman bergeser saat menu terbuka (lihat base.css)
watchEffect(() =>
  document.body.classList.toggle("menu-terbuka", menuTerbuka.value),
);

// ========== MENU USER ==========
async function keluar() {
  await fetch("/api/auth/logout", { method: "POST" });
  location.href = "/pages/login.html";
}

// Klik di luar menu user -> kotak tertutup
const tutupKotak = () => (kotakTerbuka.value = false);

onMounted(() => {
  document.addEventListener("click", tutupKotak);
  layarSempit.addEventListener("change", sesuaikanLayar);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", tutupKotak);
  layarSempit.removeEventListener("change", sesuaikanLayar);
});
</script>

<template>
  <MenuSamping v-if="menuTerbuka" :laci="laci" @tutup="menuTerbuka = false" />

  <header class="bar-atas">
    <button
      type="button"
      class="tombol-ikon"
      title="Buka / tutup menu"
      aria-label="Buka atau tutup menu"
      :aria-expanded="menuTerbuka"
      @click="menuTerbuka = !menuTerbuka"
    >
      <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
    </button>
    <div class="judul-bar">
      <span v-if="induk">{{ induk.label }} / </span>
      <template v-if="rincian">
        <span>{{ judul }} / </span>
        <strong>{{ rincian }}</strong>
      </template>
      <strong v-else>{{ judul }}</strong>
    </div>

    <div class="menu-user">
      <button
        type="button"
        class="tombol-user"
        @click.stop="kotakTerbuka = !kotakTerbuka"
      >
        <span class="inisial-user">{{
          user.nama.charAt(0).toUpperCase()
        }}</span>
        <span class="nama-user"
          >{{ user.nama }}
          <small>{{ NAMA_PERAN[user.peran] || user.peran }}</small></span
        >
        <svg class="panah-user" viewBox="0 0 24 24">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div class="kotak-user" :hidden="!kotakTerbuka">
        <div class="kotak-user-info">
          <strong>{{ user.nama }}</strong>
          <span>{{ NAMA_PERAN[user.peran] || user.peran }}</span>
        </div>
        <button type="button" class="tombol-keluar" @click="keluar">
          Keluar
        </button>
      </div>
    </div>
  </header>
</template>
