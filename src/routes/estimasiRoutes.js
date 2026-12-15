const express = require("express");
const router = express.Router();
const estimasi = require("../controller/estimasiController");

router.get("/", estimasi.getAll);
router.post("/", estimasi.create);
router.get("/:id", estimasi.getById);
router.put("/:id/kirim", estimasi.kirim);
router.post("/:id/produk", estimasi.tambahProduk);
router.post("/:id/ppic", estimasi.tambahPpic); // PPIC tambah produk yang tidak diisi marketing

router.put("/produk/:barisId/marketing", estimasi.updateMarketing);
router.put("/produk/:barisId/ppic", estimasi.updatePpic);
router.delete("/produk/:barisId", estimasi.hapusProduk);
router.delete("/:id", estimasi.hapus);

router.post("/:id/revisi", estimasi.buatRevisi);
router.put("/:id/terima", estimasi.terima);

module.exports = router;
