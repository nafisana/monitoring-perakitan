const express = require("express");
const router = express.Router();
const kebutuhanController = require("../controller/kebutuhanController");

router.get("/:estimasiId", kebutuhanController.getByEstimasi);

module.exports = router;
