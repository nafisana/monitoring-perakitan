// Simpan di: src/routes/sparepartRoutes.js
// (penjaga login/peran dipasang di server.js)
const express = require("express");
const router = express.Router();
const c = require("../controller/sparepartController");
const uploadGambar = require("../middleware/uploadGambar");

router.get("/", c.getAll);
router.get("/:id", c.getById);
router.post("/", uploadGambar, c.create);
router.put("/:id", uploadGambar, c.update);
router.delete("/:id", c.remove);

module.exports = router;
