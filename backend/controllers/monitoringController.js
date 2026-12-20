const Monitoring = require("../models/Monitoring");
const { balasError } = require("../utils/balasError");

// GET /api/monitoring/:estimasiId
exports.ambilPerEstimasi = async (req, res) => {
  try {
    res.json(await Monitoring.ambilPerEstimasi(req.params.estimasiId));
  } catch (err) {
    balasError(res, err);
  }
};
