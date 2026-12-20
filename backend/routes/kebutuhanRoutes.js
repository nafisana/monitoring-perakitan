const express = require("express");
const router = express.Router();
const kebutuhanController = require("../controllers/kebutuhanController");

router.get("/:estimasiId", kebutuhanController.ambilPerEstimasi);

module.exports = router;
