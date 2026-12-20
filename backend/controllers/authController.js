const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { balasError } = require("../utils/balasError");

const LAMA_LOGIN = 12 * 60 * 60 * 1000; // 12 jam (1 shift kerja), lalu harus login ulang

// Cookie token: httpOnly (tidak terbaca JavaScript), secure kalau sudah HTTPS
const OPSI_COOKIE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.USE_HTTPS === "true",
};

// POST /api/auth/login  body: { username, password }
exports.login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ pesan: "Username dan password wajib diisi" });
  }
  try {
    const user = await User.ambilPerUsername(username);
    // Pesan dibuat sama supaya orang tidak bisa menebak username mana yang ada
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ pesan: "Username atau password salah" });
    }

    const data = {
      id: user.id,
      username: user.username,
      nama: user.nama,
      peran: user.peran,
    };
    const token = jwt.sign(data, process.env.JWT_SECRET, { expiresIn: "12h" });

    res.cookie("token", token, { ...OPSI_COOKIE, maxAge: LAMA_LOGIN });
    res.json({ pesan: "Login berhasil", user: data });
  } catch (err) {
    balasError(res, err);
  }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  res.clearCookie("token", OPSI_COOKIE);
  res.json({ pesan: "Berhasil keluar" });
};

// GET /api/auth/saya  -> siapa yang sedang login (dipakai tampilan)
exports.saya = (req, res) => {
  res.json(req.user);
};
