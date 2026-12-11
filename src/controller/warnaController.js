const Warna = require("../models/Warna");

// GET /api/warna
exports.getAll = async (req, res) => {
  try {
    res.json(await Warna.getAll());
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// POST /api/warna
exports.create = async (req, res) => {
  try {
    res.status(201).json(await Warna.create(req.body));
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// PUT /api/warna/:id
exports.update = async (req, res) => {
  try {
    const jumlah = await Warna.update(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Warna tidak ditemukan" });
    res.json({ pesan: "Warna diperbarui" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// DELETE /api/warna/:id
exports.remove = async (req, res) => {
  try {
    const jumlah = await Warna.remove(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Warna tidak ditemukan" });
    res.json({ pesan: "Warna dihapus" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
