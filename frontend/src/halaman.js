// Pembuka setiap halaman (kecuali login):
//  1. Belum login -> pindah ke halaman login
//  2. Peran tidak boleh membuka halaman ini -> kembali ke Beranda
//  3. Selain admin: halaman data master hanya bisa dilihat
//  4. Pasang aplikasi Vue, data user bisa diambil dengan inject("user")
// Halaman tetap tersembunyi (loading) dari awal sampai data pertamanya siap.
import { createApp } from "vue";
import { API } from "./api.js";
import { HALAMAN_MASTER, bolehBuka } from "./akses.js";
import { mulaiMemuat, selesaiMemuat } from "./utils/memuat.js";

export async function mulaiHalaman(Halaman) {
  mulaiMemuat(true);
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

  // Data pertama halaman sudah mulai diambil saat mount, loading berlanjut
  createApp(Halaman).provide("user", user).mount("#aplikasi");
  selesaiMemuat(true);
}
