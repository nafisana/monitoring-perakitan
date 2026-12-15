// Penjaga (middleware) login & peran
// Simpan di: src/middleware/auth.js  (ganti seluruh isinya)
const jwt = require("jsonwebtoken");

// 1. Wajib login: baca token dari cookie, kalau valid simpan datanya di req.user
function wajibLogin(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ pesan: "Silakan login dulu" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, username, nama, peran }
    next();
  } catch {
    res.status(401).json({ pesan: "Sesi habis, silakan login ulang" });
  }
}

// 2. Hanya peran tertentu. Admin selalu boleh.
//    Contoh: bolehPeran("perakitan") -> perakitan dan admin boleh
function bolehPeran(...peranDiizinkan) {
  return (req, res, next) => {
    const peran = req.user?.peran;
    if (peran === "admin" || peranDiizinkan.includes(peran)) return next();
    res.status(403).json({ pesan: "Anda tidak punya akses untuk ini" });
  };
}

// 3. Data master (brand, warna, casing, produk): semua boleh lihat, hanya admin boleh ubah
function lihatSemuaUbahAdmin(req, res, next) {
  if (req.method === "GET") return next();
  return bolehPeran()(req, res, next); // tanpa peran tambahan = admin saja
}

// 4. Form estimasi dipakai dua bagian:
//    - lihat (GET): marketing dan perakitan
//    - terima/tolak PPIC (.../ppic dan .../terima): perakitan
//    - sisanya (buat, tambah produk, kirim, revisi, hapus): marketing
function aksesEstimasi(req, res, next) {
  if (req.method === "GET")
    return bolehPeran("marketing", "perakitan")(req, res, next);
  if (/\/(ppic|terima)$/.test(req.path))
    return bolehPeran("perakitan")(req, res, next);
  return bolehPeran("marketing")(req, res, next);
}

module.exports = { wajibLogin, bolehPeran, lihatSemuaUbahAdmin, aksesEstimasi };
