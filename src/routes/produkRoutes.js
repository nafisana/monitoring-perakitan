const express = require("express");
const router = express.Router();
const produk = require("../controller/produkController");

router.get("/", produk.getAll);
router.get("/:id", produk.getById);
router.post("/", produk.create);
router.put("/:id", produk.update);
router.delete("/:id", produk.remove);

module.exports = router;
