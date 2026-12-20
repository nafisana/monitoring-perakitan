// Aturan halaman dan menu per peran (admin selalu boleh)

// Halaman yang dibatasi -> peran yang boleh
export const AKSES_HALAMAN = {
  "/pages/form-estimasi.html": ["marketing"],
  "/pages/form-estimasi-brand.html": ["marketing"],
  "/pages/perakitan.html": ["perakitan"],
  "/pages/perakitan-brand.html": ["perakitan"],
};

// Halaman data master: semua boleh lihat, hanya admin boleh ubah
export const HALAMAN_MASTER = [
  "/pages/brand.html",
  "/pages/warna.html",
  "/pages/casing.html",
  "/pages/sparepart.html",
  "/pages/produk.html",
];

// Menu nav semua halaman. Tambah halaman baru cukup di sini
export const DAFTAR_MENU = [
  { href: "/", label: "Beranda" },
  { href: "/pages/brand.html", label: "Brand" },
  { href: "/pages/warna.html", label: "Warna" },
  { href: "/pages/casing.html", label: "Casing" },
  { href: "/pages/sparepart.html", label: "Sparepart" },
  { href: "/pages/produk.html", label: "Produk" },
  { href: "/pages/form-estimasi.html", label: "Form Estimasi" },
  { href: "/pages/perakitan.html", label: "Perakitan" },
];

// Nama peran yang tampil di menu user
export const NAMA_PERAN = {
  admin: "Admin",
  marketing: "Marketing",
  perakitan: "Perakitan",
  mesin: "Mesin",
};

// Halaman tujuan setelah login sesuai peran
export const HALAMAN_AWAL = {
  admin: "/",
  marketing: "/pages/form-estimasi.html",
  perakitan: "/pages/perakitan.html",
  mesin: "/",
};

export function bolehBuka(halaman, peran) {
  const izin = AKSES_HALAMAN[halaman];
  return !izin || peran === "admin" || izin.includes(peran);
}
