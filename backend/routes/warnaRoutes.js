const express = require("express");
const router = express.Router();
const warnaController = require("../controllers/warnaController");

router.get("/", warnaController.ambilSemua);
router.get("/:id", warnaController.ambilSatu);
router.post("/", warnaController.tambah);
router.put("/:id", warnaController.ubah);
router.delete("/:id", warnaController.hapus);

module.exports = router;
