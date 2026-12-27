const PoMesin = require("../models/PoMesin");
const { balasError } = require("../utils/balasError");

// GET /api/po-mesin/brand/:brandId
exports.ambilPeriode = async (req, res) => {
  try {
    res.json(await PoMesin.ambilPeriode(req.params.brandId));
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/po-mesin/:estimasiId
exports.ambilPerEstimasi = async (req, res) => {
  try {
    res.json(await PoMesin.ambilPerEstimasi(req.params.estimasiId));
  } catch (err) {
    balasError(res, err);
  }
};

// POST /api/po-mesin/:estimasiId
// body: { item_ids: [1, 2, 3] }, quantity diambil dari rencana inject tersimpan
exports.kirim = async (req, res) => {
  try {
    const { item_ids } = req.body;
    if (
      !Array.isArray(item_ids) ||
      item_ids.length === 0 ||
      !item_ids.every(Number.isInteger)
    )
      return res.status(400).json({ pesan: "Pilih item yang akan dikirim" });
    const oleh = req.user ? req.user.nama || req.user.username : null;
    await PoMesin.kirim(req.params.estimasiId, item_ids, oleh);
    res.json({ pesan: "Rencana inject dikirim ke mesin" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
