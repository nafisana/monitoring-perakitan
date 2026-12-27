const Monitoring = require("../models/Monitoring");
const { balasError } = require("../utils/balasError");

// Isian harus daftar { item_id, qty } dengan qty bulat, 0 atau lebih
const isianBenar = (daftar) =>
  Array.isArray(daftar) &&
  daftar.every(
    (b) =>
      Number.isInteger(b?.item_id) &&
      Number.isInteger(b.qty) &&
      b.qty >= 0 &&
      b.qty <= 2147483647, // batas kolom INT
  );

// GET /api/monitoring/:estimasiId
exports.ambilPerEstimasi = async (req, res) => {
  try {
    res.json(await Monitoring.ambilPerEstimasi(req.params.estimasiId));
  } catch (err) {
    balasError(res, err);
  }
};

// PUT /api/monitoring/:estimasiId
// body: { tanggal_so, po: [{ item_id, qty }], rencana: [{ item_id, qty }] }
exports.simpan = async (req, res) => {
  try {
    const { tanggal_so = null, po, rencana } = req.body;
    if (!isianBenar(po) || !isianBenar(rencana))
      return res.status(400).json({
        pesan: "PO minggu ini dan rencana inject harus angka bulat, minimal 0",
      });
    const oleh = req.user ? req.user.nama || req.user.username : null;
    await Monitoring.simpan(
      req.params.estimasiId,
      { tanggal_so, po, rencana },
      oleh,
    );
    res.json({ pesan: "Data disimpan" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
