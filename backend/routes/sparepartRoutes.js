const express = require("express");
const router = express.Router();
const sparepartController = require("../controllers/sparepartController");
const uploadGambar = require("../middleware/uploadGambar");

router.get("/", sparepartController.ambilSemua);
router.get("/brand", sparepartController.ambilSparepartBrand);
router.get("/:id", sparepartController.ambilSatu);
router.post("/", uploadGambar, sparepartController.tambah);
router.put("/:id", uploadGambar, sparepartController.ubah);
router.delete("/:id", sparepartController.hapus);

module.exports = router;
