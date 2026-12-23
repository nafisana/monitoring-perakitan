// Simpan dan hapus gambar di Cloudinary
const path = require("path");
const fs = require("fs");
const cloudinary = require("../config/cloudinary");
const { ErrorPengguna } = require("./balasError");

// Unggah gambar (file dari multer) ke folder Cloudinary, hasilnya alamat https
async function simpanGambar(file, folder) {
  if (!file) return null;
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  if (!cloud_name || !api_key || !api_secret) {
    throw new ErrorPengguna("Kunci Cloudinary di .env belum diisi");
  }

  try {
    const isi = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
    const hasil = await cloudinary.uploader.upload(isi, {
      folder,
      allowed_formats: ["jpg", "png", "webp"],
      timeout: 30000,
    });
    return hasil.secure_url;
  } catch (err) {
    console.error("Gagal unggah ke Cloudinary:", err.message || err);
    throw new ErrorPengguna("Gambar gagal diunggah, coba lagi");
  }
}

// Hapus gambar berdasarkan alamatnya. Kalau gagal cukup dicatat di log,
// karena data di database sudah telanjur berubah
async function hapusGambar(alamat) {
  if (!alamat) return;

  // Gambar lama yang masih di folder uploads/ komputer ini
  if (alamat.startsWith("/uploads/")) {
    fs.unlink(path.join(__dirname, "../..", alamat), () => {});
    return;
  }

  // Contoh: https://res.cloudinary.com/nama/image/upload/v123/sparepart/abc.jpg
  // -> id gambarnya sparepart/abc
  const idGambar = alamat.match(/\/upload\/(?:v\d+\/)?(.+)\.\w+$/)?.[1];
  if (!idGambar) return;
  try {
    await cloudinary.uploader.destroy(idGambar, {
      invalidate: true,
      timeout: 30000,
    });
  } catch (err) {
    console.error("Gagal hapus di Cloudinary:", err.message || err);
  }
}

module.exports = { simpanGambar, hapusGambar };
