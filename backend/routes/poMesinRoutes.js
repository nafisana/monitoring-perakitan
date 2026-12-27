const express = require("express");
const router = express.Router();
const poMesinController = require("../controllers/poMesinController");

router.get("/brand/:brandId", poMesinController.ambilPeriode);
router.get("/:estimasiId", poMesinController.ambilPerEstimasi);
router.post("/:estimasiId", poMesinController.kirim); // tombol Kirim ke Mesin

module.exports = router;
