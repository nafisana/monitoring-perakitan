const Kebutuhan = require("../models/Kebutuhan");

// GET /api/kebutuhan/:estimasiId
exports.getByEstimasi = async (req, res) => {
  try {
    res.json(await Kebutuhan.getByEstimasi(req.params.estimasiId));
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};
