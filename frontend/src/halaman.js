// Pembuka setiap halaman (kecuali login):
//  1. Belum login -> pindah ke halaman login
//  2. Peran tidak boleh membuka halaman ini -> kembali ke Beranda
//  3. Selain admin: halaman data master hanya bisa dilihat
//  4. Pasang aplikasi Vue, data user bisa diambil dengan inject("user")
//  5. Pasang aturan isian angka: panah pindah baris, angka tidak berubah
// "Mohon tunggu..." tampil sejak awal sampai data pertama halaman siap.
import { createApp } from "vue";
import { API } from "./api.js";
import { HALAMAN_MASTER, bolehBuka } from "./akses.js";
import { pasangIsianAngka } from "./utils/isianAngka.js";
import { mulaiMemuat, selesaiMemuat } from "./utils/memuat.js";

export async function mulaiHalaman(Halaman) {
  mulaiMemuat();
  let user;
  try {
    user = await API.get("/api/auth/saya");
  } catch {
    const kembali = encodeURIComponent(location.pathname + location.search);
    location.href = `/pages/login.html?kembali=${kembali}`;
    return;
  }

  if (!bolehBuka(location.pathname, user.peran)) {
    location.href = "/";
    return;
  }

  if (user.peran !== "admin" && HALAMAN_MASTER.includes(location.pathname)) {
    document.body.classList.add("hanya-lihat");
  }

  pasangIsianAngka();
  // Data pertama halaman mulai diambil saat mount, jadi loading berlanjut
  createApp(Halaman).provide("user", user).mount("#aplikasi");
  selesaiMemuat();
}
