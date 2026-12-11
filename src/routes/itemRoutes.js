const router = require("express").Router();
const item = require("../controller/itemController");

router.get("/", item.getAll);
router.post("/preview", item.preview);
router.post("/casing-baru", item.createDenganCasingBaru);
router.post("/", item.create);
router.put("/:id", item.update);
router.delete("/:id", item.remove);

module.exports = router;
