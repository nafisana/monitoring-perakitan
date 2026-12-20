const { pool } = require("../config/db");

const User = {
  // Cari user aktif berdasarkan username (dipakai saat login)
  async ambilPerUsername(username) {
    const [rows] = await pool.query(
      "SELECT * FROM `user` WHERE username = ? AND aktif = 1",
      [username],
    );
    return rows[0];
  },
};

module.exports = User;
