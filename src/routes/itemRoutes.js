const express = require("express");
const router = express.Router();
const itemController = require("../controller/itemController");

router.get("/", itemController.getAll);
router.post("/preview", itemController.preview);
router.post("/casing-baru", itemController.createDenganCasingBaru);
router.post("/", itemController.create);
router.put("/casing/:casingId/isi-packing", itemController.ubahIsiPacking);
router.put("/:id", itemController.update);
router.delete("/:id", itemController.remove);

module.exports = router;
