const express = require("express");
const router = express.Router();
const stok = require("../controller/stokController");

router.get("/", stok.getStok); // stok saat ini
router.get("/so", stok.getFormSO); // isi pop up Input SO
router.put("/so", stok.simpanSO); // simpan SO
router.get("/mutasi", stok.getMutasi); // isi tabel keluar masuk
router.put("/mutasi", stok.simpanMutasi); // simpan tabel keluar masuk

module.exports = router;
