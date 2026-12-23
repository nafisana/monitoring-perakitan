// Penerima file gambar dari form (pakai multer)
const multer = require("multer");
const path = require("path");

// Hanya format gambar ini yang diterima (cek ekstensi dan tipe file)
const EKSTENSI_GAMBAR = [".jpg", ".jpeg", ".png", ".webp"];
const TIPE_GAMBAR = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(), // ditahan di memori, lalu dikirim ke Cloudinary
  limits: { fileSize: 2 * 1024 * 1024 }, // maksimal 2 MB
  fileFilter: (req, file, cb) => {
    const ekstensi = path.extname(file.originalname).toLowerCase();
    if (
      EKSTENSI_GAMBAR.includes(ekstensi) &&
      TIPE_GAMBAR.includes(file.mimetype)
    ) {
      return cb(null, true);
    }
    cb(new Error("File harus berupa gambar jpg, png, atau webp"));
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
