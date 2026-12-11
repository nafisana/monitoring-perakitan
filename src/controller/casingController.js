const Casing = require("../models/Casing");

exports.getAll = async (req, res) => {
  try {
    res.json(await Casing.getAll());
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const data = await Casing.getById(req.params.id);
    if (!data) return res.status(404).json({ pesan: "Casing tidak ditemukan" });
    res.json(data);
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    if (!req.body.nama_casing) {
      return res.status(400).json({ pesan: "nama_casing wajib diisi" });
    }
    res.status(201).json(await Casing.create(req.body));
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const jumlah = await Casing.update(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Casing tidak ditemukan" });
    res.json({ pesan: "Casing diperbarui" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const jumlah = await Casing.remove(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Casing tidak ditemukan" });
    res.json({ pesan: "Casing dihapus" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
