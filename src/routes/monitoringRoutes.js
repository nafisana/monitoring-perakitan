const express = require("express");
const router = express.Router();
const monitoring = require("../controller/monitoringController");

router.get("/:estimasiId", monitoring.getByEstimasi);

module.exports = router;
