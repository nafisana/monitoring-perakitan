const express = require("express");
const router = express.Router();
const brand = require("../controller/brandController");

router.get("/", brand.getAll);
router.post("/", brand.create);
router.put("/:id", brand.update);
router.delete("/:id", brand.remove);

module.exports = router;
