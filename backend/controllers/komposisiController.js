const Komposisi = require("../models/Komposisi");
const { balasError } = require("../utils/balasError");

// GET /api/komposisi/produk/:produk_id
exports.ambilPerProduk = async (req, res) => {
  try {
    res.json(await Komposisi.ambilPerProduk(req.params.produk_id));
  } catch (err) {
    balasError(res, err);
  }
};

// POST /api/komposisi
exports.tambah = async (req, res) => {
  const { produk_id, item_id, qty_per_karton } = req.body;
  if (!produk_id || !item_id || !qty_per_karton) {
    return res
      .status(400)
      .json({ pesan: "produk_id, item_id, dan qty_per_karton wajib diisi" });
  }
  try {
    res.status(201).json(await Komposisi.tambah(req.body));
  } catch (err) {
    balasError(res, err, 400);
  }
};

// PUT /api/komposisi/:id
exports.ubah = async (req, res) => {
  if (!req.body.qty_per_karton) {
    return res.status(400).json({ pesan: "qty_per_karton wajib diisi" });
  }
  try {
    const jumlah = await Komposisi.ubah(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Komposisi tidak ditemukan" });
    res.json({ pesan: "Komposisi diubah" });
  } catch (err) {
    balasError(res, err, 400);
  }
};

// DELETE /api/komposisi/:id
exports.hapus = async (req, res) => {
  try {
    const jumlah = await Komposisi.hapus(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Komposisi tidak ditemukan" });
    res.json({ pesan: "Komposisi dihapus" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
