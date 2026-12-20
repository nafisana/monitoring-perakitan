const express = require("express");
const router = express.Router();
const komposisiSparepartController = require("../controllers/komposisiSparepartController");

router.get("/", komposisiSparepartController.ambilSemua);
router.post("/", komposisiSparepartController.tambah);
router.put("/:id", komposisiSparepartController.ubah);
router.delete("/:id", komposisiSparepartController.hapus);

module.exports = router;
