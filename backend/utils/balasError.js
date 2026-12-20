// Balasan error API yang aman: detail database tidak dikirim ke pengguna

// Error dengan pesan untuk pengguna (validasi, data tidak ditemukan)
class ErrorPengguna extends Error {}

// Pesan singkat untuk error database yang sering muncul
const PESAN_DB = {
  ER_DUP_ENTRY: "Data sudah ada",
  ER_ROW_IS_REFERENCED_2: "Data masih dipakai di data lain",
  ER_NO_REFERENCED_ROW_2: "Data terkait tidak ditemukan",
  ER_BAD_NULL_ERROR: "Ada isian wajib yang kosong",
  ER_DATA_TOO_LONG: "Isian terlalu panjang",
  ER_TRUNCATED_WRONG_VALUE: "Format isian salah",
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: "Format isian salah",
  WARN_DATA_TRUNCATED: "Format isian salah",
};

function balasError(res, err, status = 500) {
  if (err instanceof ErrorPengguna) {
    return res.status(status).json({ pesan: err.message });
  }
  console.error(err); // detail lengkap hanya di log server
  res
    .status(status)
    .json({ pesan: PESAN_DB[err.code] || "Terjadi kesalahan di server" });
}

module.exports = { ErrorPengguna, balasError };
