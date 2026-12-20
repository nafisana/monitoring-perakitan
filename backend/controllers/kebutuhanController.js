const Kebutuhan = require("../models/Kebutuhan");
const { balasError } = require("../utils/balasError");

// GET /api/kebutuhan/:estimasiId
exports.ambilPerEstimasi = async (req, res) => {
  try {
    res.json(await Kebutuhan.ambilPerEstimasi(req.params.estimasiId));
  } catch (err) {
    balasError(res, err);
  }
};
