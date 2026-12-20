const express = require("express");
const router = express.Router();
const brandController = require("../controllers/brandController");

router.get("/", brandController.ambilSemua);
router.post("/", brandController.tambah);
router.put("/:id", brandController.ubah);
router.delete("/:id", brandController.hapus);

module.exports = router;
