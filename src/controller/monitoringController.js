const Monitoring = require("../models/Monitoring");

// GET /api/monitoring/:estimasiId
exports.getByEstimasi = async (req, res) => {
  try {
    res.json(await Monitoring.getByEstimasi(req.params.estimasiId));
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};
