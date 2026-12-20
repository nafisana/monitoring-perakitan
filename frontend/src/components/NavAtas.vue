<!-- Menu atas semua halaman: link sesuai peran + menu user (nama, Keluar) -->
<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from "vue";
import { DAFTAR_MENU, NAMA_PERAN, bolehBuka } from "../akses.js";

const user = inject("user");
const kotakTerbuka = ref(false);

// Halaman per brand ikut menandai menu induknya
const halaman = location.pathname
  .replace("perakitan-brand.html", "perakitan.html")
  .replace("form-estimasi-brand.html", "form-estimasi.html");

const menu = computed(() =>
  DAFTAR_MENU.filter((m) => bolehBuka(m.href, user.peran)),
);

function aktif(href) {
  return href === "/"
    ? halaman === "/" || halaman === "/index.html"
    : halaman === href;
}

async function keluar() {
  await fetch("/api/auth/logout", { method: "POST" });
  location.href = "/pages/login.html";
}

// Klik di luar menu user -> kotak tertutup
const tutupKotak = () => (kotakTerbuka.value = false);

// Tinggi menu disimpan di --tinggi-nav, supaya bar yang menempel (sticky)
// berhenti tepat di bawah menu, tidak tertutup (menu bisa 2 baris di HP)
const elNav = ref(null);
const pantauTinggi = new ResizeObserver(() =>
  document.documentElement.style.setProperty(
    "--tinggi-nav",
    `${elNav.value.offsetHeight}px`,
  ),
);

onMounted(() => {
  document.addEventListener("click", tutupKotak);
  pantauTinggi.observe(elNav.value);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", tutupKotak);
  pantauTinggi.disconnect();
});
</script>

<template>
  <nav ref="elNav">
    <a
      v-for="m in menu"
      :key="m.href"
      :href="m.href"
      :class="{ aktif: aktif(m.href) }"
      >{{ m.label }}</a
    >
    <div class="menu-user">
      <button
        type="button"
        class="tombol-user"
        @click.stop="kotakTerbuka = !kotakTerbuka"
      >
        <span class="inisial-user">{{
          user.nama.charAt(0).toUpperCase()
        }}</span>
        <span>{{ user.nama }}</span>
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
  </nav>
</template>
