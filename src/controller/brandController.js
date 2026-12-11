const Brand = require("../models/Brand");

exports.getAll = async (req, res) => {
  try {
    res.json(await Brand.getAll());
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

exports.create = async (req, res) => {
  if (!req.body.nama_brand) {
    return res.status(400).json({ pesan: "nama_brand wajib diisi" });
  }
  try {
    res.status(201).json(await Brand.create(req.body));
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const jumlah = await Brand.update(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Brand tidak ditemukan" });
    res.json({ pesan: "Brand diubah" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const jumlah = await Brand.remove(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Brand tidak ditemukan" });
    res.json({ pesan: "Brand dihapus" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
