const Stok = require("../models/Stok");
const { balasError } = require("../utils/balasError");

const JENIS = ["terima", "pakai"];
const SHIFT = ["P", "S", "M"];

// GET /api/stok?brand_id=1  → stok saat ini (tab Stok Casing)
exports.ambilStok = async (req, res) => {
  try {
    const { brand_id } = req.query;
    if (!brand_id)
      return res.status(400).json({ pesan: "brand_id wajib diisi" });
    const tanggal_so_terakhir = await Stok.ambilTanggalSOTerakhir(brand_id);
    const items = await Stok.ambilSaatIni(brand_id);
    res.json({ tanggal_so_terakhir, items });
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/stok/so?brand_id=1&tanggal=2026-12-14  → isi pop up Input SO
exports.ambilFormSO = async (req, res) => {
  try {
    const { brand_id, tanggal } = req.query;
    if (!brand_id || !tanggal)
      return res
        .status(400)
        .json({ pesan: "brand_id dan tanggal wajib diisi" });
    res.json(await Stok.ambilFormSO(brand_id, tanggal));
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/stok/so/tanggal?brand_id=1  → semua tanggal SO (pilihan Riwayat SO)
exports.ambilDaftarTanggalSO = async (req, res) => {
  try {
    const { brand_id } = req.query;
    if (!brand_id)
      return res.status(400).json({ pesan: "brand_id wajib diisi" });
    res.json(await Stok.ambilDaftarTanggalSO(brand_id));
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/stok/so/riwayat?brand_id=1&tanggal=2026-12-14  → isi Riwayat SO
exports.ambilRiwayatSO = async (req, res) => {
  try {
    const { brand_id, tanggal } = req.query;
    if (!brand_id || !tanggal)
      return res
        .status(400)
        .json({ pesan: "brand_id dan tanggal wajib diisi" });
    res.json(await Stok.ambilRiwayatSO(brand_id, tanggal));
  } catch (err) {
    balasError(res, err);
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
    balasError(res, err, 400);
  }
};

// GET /api/stok/mutasi?brand_id=1&jenis=terima&dari=2026-12-14&sampai=2026-12-19
exports.ambilMutasi = async (req, res) => {
  try {
    const { brand_id, jenis, dari, sampai } = req.query;
    if (!brand_id || !dari || !sampai || !JENIS.includes(jenis))
      return res.status(400).json({
        pesan: "brand_id, jenis (terima/pakai), dari, sampai wajib diisi",
      });
    res.json(await Stok.ambilMutasi(brand_id, dari, sampai, jenis));
  } catch (err) {
    balasError(res, err);
  }
};

// PUT /api/stok/mutasi  body: { brand_id, jenis, baris: [{ item_id, tanggal, shift, qty }] }
exports.simpanMutasi = async (req, res) => {
  try {
    const { brand_id, jenis, baris } = req.body;
    if (!brand_id || !JENIS.includes(jenis) || !Array.isArray(baris))
      return res.status(400).json({
        pesan: "brand_id, jenis (terima/pakai) dan baris wajib diisi",
      });
    if (baris.some((b) => !SHIFT.includes(b.shift)))
      return res.status(400).json({ pesan: "Shift harus P, S atau M" });
    await Stok.simpanMutasi(brand_id, jenis, baris);
    res.json({ pesan: "Data disimpan" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
