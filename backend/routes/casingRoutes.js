const router = require("express").Router();
const casingController = require("../controllers/casingController");

router.get("/", casingController.ambilSemua);
router.get("/:id", casingController.ambilSatu);
router.post("/", casingController.tambah);
router.put("/:id", casingController.ubah);
router.delete("/:id", casingController.hapus);

module.exports = router;
