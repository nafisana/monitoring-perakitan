const Stok = require("../models/Stok");

// GET /api/stok?brand_id=1
exports.getStok = async (req, res) => {
  try {
    const { brand_id } = req.query;
    if (!brand_id)
      return res.status(400).json({ pesan: "brand_id wajib diisi" });
    res.json(await Stok.getByBrand(brand_id));
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// PUT /api/stok  body: { brand_id, item_id, stok_packing, stok_ecer }
exports.simpanStok = async (req, res) => {
  try {
    await Stok.simpan(req.body);
    res.json({ pesan: "Stok disimpan" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
