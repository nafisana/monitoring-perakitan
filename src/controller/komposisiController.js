const Komposisi = require("../models/Komposisi");

// GET /api/komposisi/produk/:produk_id
exports.getByProduk = async (req, res) => {
  try {
    res.json(await Komposisi.getByProduk(req.params.produk_id));
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// POST /api/komposisi
exports.create = async (req, res) => {
  const { produk_id, item_id, qty_per_karton } = req.body;
  if (!produk_id || !item_id || !qty_per_karton) {
    return res
      .status(400)
      .json({ pesan: "produk_id, item_id, dan qty_per_karton wajib diisi" });
  }
  try {
    res.status(201).json(await Komposisi.create(req.body));
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// PUT /api/komposisi/:id
exports.update = async (req, res) => {
  if (!req.body.qty_per_karton) {
    return res.status(400).json({ pesan: "qty_per_karton wajib diisi" });
  }
  try {
    const jumlah = await Komposisi.update(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Komposisi tidak ditemukan" });
    res.json({ pesan: "Komposisi diubah" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// DELETE /api/komposisi/:id
exports.remove = async (req, res) => {
  try {
    const jumlah = await Komposisi.remove(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Komposisi tidak ditemukan" });
    res.json({ pesan: "Komposisi dihapus" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
