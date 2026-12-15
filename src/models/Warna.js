// Simpan di: src/models/Warna.js
const { pool } = require("../config/db");

const Warna = {
  async getAll() {
    const [rows] = await pool.query(
      "SELECT id, warna, kode_warna, kode_masterbatch FROM warna ORDER BY id",
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await pool.query(
      "SELECT id, warna, kode_warna, kode_masterbatch FROM warna WHERE id = ?",
      [id],
    );
    return rows[0];
  },

  async create({ warna, kode_warna, kode_masterbatch }) {
    const [hasil] = await pool.query(
      "INSERT INTO warna (warna, kode_warna, kode_masterbatch) VALUES (?, ?, ?)",
      [warna, kode_warna, kode_masterbatch || null],
    );
    return hasil.insertId;
  },

  async update(id, { warna, kode_warna, kode_masterbatch }) {
    const [hasil] = await pool.query(
      "UPDATE warna SET warna = ?, kode_warna = ?, kode_masterbatch = ? WHERE id = ?",
      [warna, kode_warna, kode_masterbatch || null, id],
    );
    return hasil.affectedRows;
  },

  async remove(id) {
    const [hasil] = await pool.query("DELETE FROM warna WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Warna;
