const express = require("express");
const router = express.Router();
const estimasiController = require("../controllers/estimasiController");

router.get("/", estimasiController.ambilSemua);
router.post("/", estimasiController.tambah);
router.get("/:id", estimasiController.ambilSatu);
router.put("/:id/kirim", estimasiController.kirim);
router.post("/:id/produk", estimasiController.tambahProduk);
router.post("/:id/ppic", estimasiController.tambahPpic); // PPIC tambah produk yang tidak diisi marketing

router.put("/produk/:barisId/marketing", estimasiController.ubahMarketing);
router.put("/produk/:barisId/ppic", estimasiController.ubahPpic);
router.delete("/produk/:barisId", estimasiController.hapusProduk);
router.delete("/:id", estimasiController.hapus);

router.post("/:id/revisi", estimasiController.buatRevisi);
router.put("/:id/terima", estimasiController.terima);

module.exports = router;
