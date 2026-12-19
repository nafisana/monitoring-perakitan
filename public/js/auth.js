// Penjaga login di tampilan, dipakai SEMUA halaman (kecuali login.html)
// Simpan di: public/js/auth.js
// Tugasnya:
//  1. Kalau belum login -> pindah ke halaman login
//  2. Kalau peran tidak boleh membuka halaman ini -> kembali ke Beranda
//  3. Sembunyikan menu nav yang tidak boleh dibuka
//  4. Tampilkan nama user + tombol Keluar di navbar
//  5. Selain admin: sembunyikan tombol tambah/ubah/hapus di halaman data master

// Halaman yang dibatasi -> peran yang boleh (admin selalu boleh)
const AKSES_HALAMAN = {
  "/pages/form-estimasi.html": ["marketing"],
  "/pages/form-estimasi-brand.html": ["marketing"],
  "/pages/perakitan.html": ["perakitan"],
  "/pages/perakitan-brand.html": ["perakitan"],
};

// Halaman data master: semua boleh lihat, hanya admin boleh ubah
const HALAMAN_MASTER = [
  "/pages/brand.html",
  "/pages/warna.html",
  "/pages/casing.html",
  "/pages/sparepart.html",
  "/pages/produk.html",
];

function bolehBuka(halaman, peran) {
  const izin = AKSES_HALAMAN[halaman];
  return !izin || peran === "admin" || izin.includes(peran);
}

async function keluar() {
  await fetch("/api/auth/logout", { method: "POST" });
  location.href = "/pages/login.html";
}

// Nama peran yang tampil di menu user
const NAMA_PERAN = {
  admin: "Admin",
  marketing: "Marketing",
  perakitan: "Perakitan",
  mesin: "Mesin",
};

// Menu user: tombol (inisial + nama) dan kotak turun berisi peran + Keluar
function buatMenuUser(user) {
  const wadah = document.createElement("div");
  wadah.className = "menu-user";

  const tombol = document.createElement("button");
  tombol.type = "button";
  tombol.className = "tombol-user";
  const inisial = document.createElement("span");
  inisial.className = "inisial-user";
  inisial.textContent = user.nama.charAt(0).toUpperCase();
  const nama = document.createElement("span");
  nama.textContent = user.nama;
  tombol.append(inisial, nama);

  const kotak = document.createElement("div");
  kotak.className = "kotak-user";
  kotak.hidden = true;
  const info = document.createElement("div");
  info.className = "kotak-user-info";
  const namaLengkap = document.createElement("strong");
  namaLengkap.textContent = user.nama;
  const peran = document.createElement("span");
  peran.textContent = NAMA_PERAN[user.peran] || user.peran;
  info.append(namaLengkap, peran);
  const tombolKeluar = document.createElement("button");
  tombolKeluar.type = "button";
  tombolKeluar.className = "tombol-keluar";
  tombolKeluar.textContent = "Keluar";
  tombolKeluar.addEventListener("click", keluar);
  kotak.append(info, tombolKeluar);

  // Buka/tutup saat diklik, tutup kalau klik di luar
  tombol.addEventListener("click", (e) => {
    e.stopPropagation();
    kotak.hidden = !kotak.hidden;
  });
  document.addEventListener("click", () => (kotak.hidden = true));

  wadah.append(tombol, kotak);
  return wadah;
}

(async function jagaHalaman() {
  // Sembunyikan isi halaman sampai pengecekan selesai, supaya tidak "berkedip"
  document.documentElement.style.visibility = "hidden";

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

  // Peran tidak boleh membuka halaman ini
  if (!bolehBuka(location.pathname, user.peran)) {
    location.href = "/";
    return;
  }

  // Sembunyikan menu nav yang tidak boleh dibuka
  document.querySelectorAll("nav a").forEach((a) => {
    if (!bolehBuka(a.getAttribute("href"), user.peran)) a.remove();
  });

  // Menu user di ujung kanan navbar: lingkaran inisial + nama, klik -> peran & Keluar
  const nav = document.querySelector("nav");
  if (nav) nav.appendChild(buatMenuUser(user));

  // Selain admin: halaman master hanya bisa dilihat
  if (user.peran !== "admin" && HALAMAN_MASTER.includes(location.pathname)) {
    document.body.classList.add("hanya-lihat");
  }

  // Simpan data user supaya bisa dipakai JS halaman lain bila perlu
  window.USER = user;
  document.documentElement.style.visibility = "";
})();
