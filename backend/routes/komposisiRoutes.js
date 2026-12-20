const express = require("express");
const router = express.Router();
const komposisiController = require("../controllers/komposisiController");

router.get("/produk/:produk_id", komposisiController.ambilPerProduk);
router.post("/", komposisiController.tambah);
router.put("/:id", komposisiController.ubah);
router.delete("/:id", komposisiController.hapus);

module.exports = router;
