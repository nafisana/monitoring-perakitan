const { ErrorPengguna } = require("./balasError");

function buatKodeItem({ no_seri, casing, warna }, daftarWarna) {
  const kosong =
    no_seri === null || no_seri === undefined || String(no_seri).trim() === "";
  const dasar = kosong ? String(casing).trim() : String(no_seri).trim();

  // Cari kode warna
  const ketemu = daftarWarna.find(
    (w) => w.warna.toUpperCase() === String(warna).trim().toUpperCase(),
  );
  if (!ketemu) {
    throw new ErrorPengguna(`Warna "${warna}" tidak ada di daftar warna`);
  }

  // Gabungkan
  return {
    kode_item: `${dasar}_${ketemu.kode_warna}`,
    nama_item: `${String(casing).trim()} ${String(warna).trim()}`,
  };
}

module.exports = { buatKodeItem };
