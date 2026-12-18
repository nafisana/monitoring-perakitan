const Stok = require("../models/Stok");

const JENIS = ["terima", "pakai"];
const SHIFT = ["P", "S", "M"];

// GET /api/stok?brand_id=1  → stok saat ini (tab Stok Casing)
exports.getStok = async (req, res) => {
  try {
    const { brand_id } = req.query;
    if (!brand_id)
      return res.status(400).json({ pesan: "brand_id wajib diisi" });
    const tanggal_so_terakhir = await Stok.getTanggalSOTerakhir(brand_id);
    const items = await Stok.getSaatIni(brand_id);
    res.json({ tanggal_so_terakhir, items });
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// GET /api/stok/so?brand_id=1&tanggal=2026-12-14  → isi pop up Input SO
exports.getFormSO = async (req, res) => {
  try {
    const { brand_id, tanggal } = req.query;
    if (!brand_id || !tanggal)
      return res
        .status(400)
        .json({ pesan: "brand_id dan tanggal wajib diisi" });
    res.json(await Stok.getFormSO(brand_id, tanggal));
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// PUT /api/stok/so  body: { brand_id, tanggal_so, baris: [{ item_id, so_packing, so_ecer }] }
exports.simpanSO = async (req, res) => {
  try {
    const { brand_id, tanggal_so, baris } = req.body;
    if (!brand_id || !tanggal_so || !Array.isArray(baris))
      return res
        .status(400)
        .json({ pesan: "brand_id, tanggal_so dan baris wajib diisi" });
    const oleh = req.user ? req.user.nama || req.user.username : null;
    await Stok.simpanSO(brand_id, tanggal_so, baris, oleh);
    res.json({ pesan: "SO disimpan" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// GET /api/stok/mutasi?brand_id=1&jenis=terima&dari=2026-12-14&sampai=2026-12-19
exports.getMutasi = async (req, res) => {
  try {
    const { brand_id, jenis, dari, sampai } = req.query;
    if (!brand_id || !dari || !sampai || !JENIS.includes(jenis))
      return res
        .status(400)
        .json({
          pesan: "brand_id, jenis (terima/pakai), dari, sampai wajib diisi",
        });
    res.json(await Stok.getMutasi(brand_id, dari, sampai, jenis));
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// PUT /api/stok/mutasi  body: { brand_id, jenis, baris: [{ item_id, tanggal, shift, qty }] }
exports.simpanMutasi = async (req, res) => {
  try {
    const { brand_id, jenis, baris } = req.body;
    if (!brand_id || !JENIS.includes(jenis) || !Array.isArray(baris))
      return res
        .status(400)
        .json({
          pesan: "brand_id, jenis (terima/pakai) dan baris wajib diisi",
        });
    if (baris.some((b) => !SHIFT.includes(b.shift)))
      return res.status(400).json({ pesan: "Shift harus P, S atau M" });
    await Stok.simpanMutasi(brand_id, jenis, baris);
    res.json({ pesan: "Data disimpan" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
