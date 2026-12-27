const express = require("express");
const router = express.Router();
const monitoringController = require("../controllers/monitoringController");

router.get("/:estimasiId", monitoringController.ambilPerEstimasi);
router.put("/:estimasiId", monitoringController.simpan); // PO minggu ini + rencana inject

module.exports = router;
