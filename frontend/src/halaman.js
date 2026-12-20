// Pembuka setiap halaman (kecuali login):
//  1. Belum login -> pindah ke halaman login
//  2. Peran tidak boleh membuka halaman ini -> kembali ke Beranda
//  3. Selain admin: halaman data master hanya bisa dilihat
//  4. Pasang aplikasi Vue, data user bisa diambil dengan inject("user")
import { createApp } from "vue";
import { HALAMAN_MASTER, bolehBuka } from "./akses.js";

export async function mulaiHalaman(Halaman) {
  let user;
  try {
    const res = await fetch("/api/auth/saya");
    if (!res.ok) throw new Error();
    user = await res.json();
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

  createApp(Halaman).provide("user", user).mount("#aplikasi");
}
