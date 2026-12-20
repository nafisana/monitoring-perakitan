const { pool } = require("../config/db");

const Warna = {
  async ambilSemua() {
    const [rows] = await pool.query(
      "SELECT id, warna, kode_warna, kode_masterbatch FROM warna ORDER BY id",
    );
    return rows;
  },

  async ambilSatu(id) {
    const [rows] = await pool.query(
      "SELECT id, warna, kode_warna, kode_masterbatch FROM warna WHERE id = ?",
      [id],
    );
    return rows[0];
  },

  async tambah({ warna, kode_warna, kode_masterbatch }) {
    const [hasil] = await pool.query(
      "INSERT INTO warna (warna, kode_warna, kode_masterbatch) VALUES (?, ?, ?)",
      [warna, kode_warna, kode_masterbatch || null],
    );
    return hasil.insertId;
  },

  async ubah(id, { warna, kode_warna, kode_masterbatch }) {
    const [hasil] = await pool.query(
      "UPDATE warna SET warna = ?, kode_warna = ?, kode_masterbatch = ? WHERE id = ?",
      [warna, kode_warna, kode_masterbatch || null, id],
    );
    return hasil.affectedRows;
  },

  async hapus(id) {
    const [hasil] = await pool.query("DELETE FROM warna WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Warna;
