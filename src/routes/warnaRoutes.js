// Simpan di: src/routes/warnaRoutes.js
// (penjaga login/peran tetap dipasang di server.js seperti sebelumnya)
const express = require("express");
const router = express.Router();
const c = require("../controller/warnaController");

router.get("/", c.getAll);
router.get("/:id", c.getById);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

module.exports = router;
