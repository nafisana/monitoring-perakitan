const express = require("express");
const router = express.Router();
const monitoringController = require("../controllers/monitoringController");

router.get("/:estimasiId", monitoringController.ambilPerEstimasi);

module.exports = router;
