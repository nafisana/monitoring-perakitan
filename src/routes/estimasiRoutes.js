const express = require("express");
const router = express.Router();
const estimasi = require("../controller/estimasiController");

router.get("/", estimasi.getAll);
router.post("/", estimasi.create);
router.get("/:id", estimasi.getById);
router.put("/:id/kirim", estimasi.kirim);
router.post("/:id/produk", estimasi.tambahProduk);

router.put("/produk/:barisId/marketing", estimasi.updateMarketing);
router.put("/produk/:barisId/ppic", estimasi.updatePpic);
router.delete("/produk/:barisId", estimasi.hapusProduk);
router.delete("/:id", estimasi.hapus);

module.exports = router;
