const router = require("express").Router();
const casing = require("../controller/casingController");

router.get("/", casing.getAll);
router.get("/:id", casing.getById);
router.post("/", casing.create);
router.put("/:id", casing.update);
router.delete("/:id", casing.remove);

module.exports = router;
