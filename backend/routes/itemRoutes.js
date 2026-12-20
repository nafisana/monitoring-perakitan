const express = require("express");
const router = express.Router();
const itemController = require("../controllers/itemController");

router.get("/", itemController.ambilSemua);
router.get("/casing-brand", itemController.ambilCasingBrand);
router.post("/preview", itemController.pratinjau);
router.post("/casing-baru", itemController.tambahDenganCasingBaru);
router.post("/", itemController.tambah);
router.put("/casing/:casingId/isi-packing", itemController.ubahIsiPacking);
router.put("/:id", itemController.ubah);
router.delete("/:id", itemController.hapus);

module.exports = router;
