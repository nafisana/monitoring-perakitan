const express = require("express");
const router = express.Router();
const stok = require("../controller/stokController");

router.get("/", stok.getStok);
router.put("/", stok.simpanStok);

module.exports = router;
