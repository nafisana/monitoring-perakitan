// Aturan halaman dan menu per peran (admin selalu boleh)

// Halaman yang dibatasi -> peran yang boleh
export const AKSES_HALAMAN = {
  "/pages/form-estimasi.html": ["marketing"],
  "/pages/form-estimasi-brand.html": ["marketing"],
  "/pages/perakitan.html": ["perakitan"],
  "/pages/perakitan-brand.html": ["perakitan"],
  "/pages/stok-sparepart.html": ["sparepart"],
  "/pages/inject.html": ["mesin"],
};

// Halaman data master: semua boleh lihat, hanya admin boleh ubah
export const HALAMAN_MASTER = [
  "/pages/brand.html",
  "/pages/warna.html",
  "/pages/casing.html",
  "/pages/sparepart.html",
  "/pages/produk.html",
];

// Menu samping semua halaman. Tambah halaman baru cukup di sini
// (menu dengan "isi" tampil sebagai dropdown)
export const DAFTAR_MENU = [
  { href: "/", label: "Beranda" },
  {
    label: "Database",
    isi: [
      { href: "/pages/brand.html", label: "Brand" },
      { href: "/pages/warna.html", label: "Warna" },
      { href: "/pages/sparepart.html", label: "Sparepart" },
      { href: "/pages/casing.html", label: "Casing" },
      { href: "/pages/produk.html", label: "Produk" },
    ],
  },
  { href: "/pages/form-estimasi.html", label: "Marketing" },
  { href: "/pages/perakitan.html", label: "Perakitan" },
  { href: "/pages/stok-sparepart.html", label: "Sparepart" }, // divisi sparepart
  { href: "/pages/inject.html", label: "Inject" },
];

// Nama peran yang tampil di menu user
export const NAMA_PERAN = {
  admin: "Admin",
  marketing: "Marketing",
  perakitan: "Perakitan",
  sparepart: "Sparepart",
  mesin: "Mesin",
};

// Halaman tujuan setelah login sesuai peran
export const HALAMAN_AWAL = {
  admin: "/",
  marketing: "/pages/form-estimasi.html",
  perakitan: "/pages/perakitan.html",
  sparepart: "/pages/stok-sparepart.html",
  mesin: "/pages/inject.html",
};

export function bolehBuka(halaman, peran) {
  const izin = AKSES_HALAMAN[halaman];
  return !izin || peran === "admin" || izin.includes(peran);
}

// Menu milik halaman yang sedang dibuka, beserta dropdown induknya (kalau ada)
export function cariMenuAktif(alamat) {
  // Halaman per brand ikut menandai menu utamanya
  const halaman = alamat
    .replace("/index.html", "/")
    .replace("-brand.html", ".html");
  for (const m of DAFTAR_MENU) {
    if (m.href === halaman) return { menu: m };
    const anak = m.isi?.find((a) => a.href === halaman);
    if (anak) return { induk: m, menu: anak };
  }
  return {};
}
