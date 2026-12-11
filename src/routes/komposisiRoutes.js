const express = require("express");
const router = express.Router();
const komposisi = require("../controller/komposisiController");

router.get("/produk/:produk_id", komposisi.getByProduk);
router.post("/", komposisi.create);
router.put("/:id", komposisi.update);
router.delete("/:id", komposisi.remove);

module.exports = router;
