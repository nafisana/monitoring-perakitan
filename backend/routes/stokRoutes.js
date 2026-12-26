const express = require("express");
const router = express.Router();
const stokController = require("../controllers/stokController");

router.get("/", stokController.ambilStok); // stok saat ini
router.get("/so", stokController.ambilFormSO); // isi pop up Input SO
router.get("/so/tanggal", stokController.ambilDaftarTanggalSO); // pilihan tanggal Riwayat SO
router.get("/so/riwayat", stokController.ambilRiwayatSO); // isi Riwayat SO
router.put("/so", stokController.simpanSO); // simpan SO
router.get("/mutasi", stokController.ambilMutasi); // isi tabel keluar masuk
router.put("/mutasi", stokController.simpanMutasi); // simpan tabel keluar masuk

module.exports = router;
