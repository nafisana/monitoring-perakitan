// Simpan di: src/routes/authRoutes.js
const express = require("express");
const router = express.Router();
const authController = require("../controller/authController");
const { wajibLogin } = require("../middleware/auth");

router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.get("/saya", wajibLogin, authController.saya);

module.exports = router;
