const KomposisiSparepart = require("../models/KomposisiSparepart");
const { balasError } = require("../utils/balasError");

// GET /api/komposisi-sparepart
exports.ambilSemua = async (req, res) => {
  try {
    res.json(await KomposisiSparepart.ambilSemua());
  } catch (err) {
    balasError(res, err);
  }
};

// POST /api/komposisi-sparepart
exports.tambah = async (req, res) => {
  const { produk_id, sparepart_id, qty_per_karton } = req.body;
  if (!produk_id || !sparepart_id || !qty_per_karton) {
    return res.status(400).json({
      pesan: "produk_id, sparepart_id, dan qty_per_karton wajib diisi",
    });
  }
  try {
    res.status(201).json(await KomposisiSparepart.tambah(req.body));
  } catch (err) {
    balasError(res, err, 400);
  }
};

// PUT /api/komposisi-sparepart/:id
exports.ubah = async (req, res) => {
  if (!req.body.qty_per_karton) {
    return res.status(400).json({ pesan: "qty_per_karton wajib diisi" });
  }
  try {
    const jumlah = await KomposisiSparepart.ubah(req.params.id, req.body);
    if (!jumlah)
      return res
        .status(404)
        .json({ pesan: "Sparepart produk tidak ditemukan" });
    res.json({ pesan: "Sparepart produk diubah" });
  } catch (err) {
    balasError(res, err, 400);
  }
};

// DELETE /api/komposisi-sparepart/:id
exports.hapus = async (req, res) => {
  try {
    const jumlah = await KomposisiSparepart.hapus(req.params.id);
    if (!jumlah)
      return res
        .status(404)
        .json({ pesan: "Sparepart produk tidak ditemukan" });
    res.json({ pesan: "Sparepart produk dihapus" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
