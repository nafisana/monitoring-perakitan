// Penerima file gambar dari form (pakai multer)
// Simpan di: src/middleware/uploadGambar.js
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Gambar disimpan di public/uploads/sparepart (bisa dibuka lewat /uploads/sparepart/...)
const FOLDER = path.join(__dirname, "../../public/uploads/sparepart");
fs.mkdirSync(FOLDER, { recursive: true });

const penyimpanan = multer.diskStorage({
  destination: FOLDER,
  // Nama file: waktu sekarang + angka acak + ekstensi asli, supaya tidak bentrok
  filename: (req, file, cb) => {
    const ekstensi = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ekstensi}`);
  },
});

const upload = multer({
  storage: penyimpanan,
  limits: { fileSize: 2 * 1024 * 1024 }, // maksimal 2 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    cb(new Error("File harus berupa gambar (jpg, png, dll)"));
  },
});

// Terima satu file dari field "gambar". Kalau gagal, balas JSON { pesan }
function uploadGambar(req, res, next) {
  upload.single("gambar")(req, res, (err) => {
    if (!err) return next();
    const pesan =
      err.code === "LIMIT_FILE_SIZE"
        ? "Ukuran gambar maksimal 2 MB"
        : err.message;
    res.status(400).json({ pesan });
  });
}

module.exports = uploadGambar;
