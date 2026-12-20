const express = require("express");
const router = express.Router();
const produkController = require("../controllers/produkController");

router.get("/", produkController.ambilSemua);
router.get("/:id", produkController.ambilSatu);
router.post("/", produkController.tambah);
router.put("/:id", produkController.ubah);
router.delete("/:id", produkController.hapus);

module.exports = router;
