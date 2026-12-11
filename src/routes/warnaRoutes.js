const router = require("express").Router();
const warna = require("../controller/warnaController");

router.get("/", warna.getAll);
router.post("/", warna.create);
router.put("/:id", warna.update);
router.delete("/:id", warna.remove);

module.exports = router;
