const Warna = require("../models/Warna");
const { balasError } = require("../utils/balasError");

// Rapikan isi form: huruf besar, spasi dibuang, kosong = null
function rapikan(body) {
  const teks = (nilai) => (nilai ? String(nilai).trim().toUpperCase() : "");
  return {
    warna: teks(body.warna),
    kode_warna: teks(body.kode_warna),
    kode_masterbatch: teks(body.kode_masterbatch) || null,
  };
}

// GET /api/warna
exports.ambilSemua = async (req, res) => {
  try {
    res.json(await Warna.ambilSemua());
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/warna/:id
exports.ambilSatu = async (req, res) => {
  try {
    const data = await Warna.ambilSatu(req.params.id);
    if (!data) return res.status(404).json({ pesan: "Warna tidak ditemukan" });
    res.json(data);
  } catch (err) {
    balasError(res, err);
  }
};

// POST /api/warna  body: { warna, kode_warna, kode_masterbatch }
exports.tambah = async (req, res) => {
  try {
    const data = rapikan(req.body);
    if (!data.warna || !data.kode_warna) {
      return res
        .status(400)
        .json({ pesan: "Nama warna dan kode warna wajib diisi" });
    }
    const id = await Warna.tambah(data);
    res.status(201).json({ pesan: "Warna ditambahkan", id });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ pesan: "Warna atau kode warna sudah ada" });
    }
    balasError(res, err);
  }
};

// PUT /api/warna/:id
exports.ubah = async (req, res) => {
  try {
    const data = rapikan(req.body);
    if (!data.warna || !data.kode_warna) {
      return res
        .status(400)
        .json({ pesan: "Nama warna dan kode warna wajib diisi" });
    }
    const berubah = await Warna.ubah(req.params.id, data);
    if (!berubah)
      return res.status(404).json({ pesan: "Warna tidak ditemukan" });
    res.json({ pesan: "Warna diubah" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ pesan: "Warna atau kode warna sudah ada" });
    }
    balasError(res, err);
  }
};

// DELETE /api/warna/:id
exports.hapus = async (req, res) => {
  try {
    const terhapus = await Warna.hapus(req.params.id);
    if (!terhapus)
      return res.status(404).json({ pesan: "Warna tidak ditemukan" });
    res.json({ pesan: "Warna dihapus" });
  } catch (err) {
    // Warna masih dipakai item (foreign key)
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        pesan: "Warna masih dipakai di item casing, tidak bisa dihapus",
      });
    }
    balasError(res, err);
  }
};
