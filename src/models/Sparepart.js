// Simpan di: src/models/Sparepart.js
const { pool } = require("../config/db");

const KOLOM = "id, kode, nama_barang, ukuran, gambar";

const Sparepart = {
  async getAll() {
    const [rows] = await pool.query(
      `SELECT ${KOLOM} FROM sparepart ORDER BY kode`,
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await pool.query(
      `SELECT ${KOLOM} FROM sparepart WHERE id = ?`,
      [id],
    );
    return rows[0];
  },

  async create({ kode, nama_barang, ukuran, gambar }) {
    const [hasil] = await pool.query(
      "INSERT INTO sparepart (kode, nama_barang, ukuran, gambar) VALUES (?, ?, ?, ?)",
      [kode, nama_barang, ukuran, gambar],
    );
    return hasil.insertId;
  },

  async update(id, { kode, nama_barang, ukuran, gambar }) {
    const [hasil] = await pool.query(
      "UPDATE sparepart SET kode = ?, nama_barang = ?, ukuran = ?, gambar = ? WHERE id = ?",
      [kode, nama_barang, ukuran, gambar, id],
    );
    return hasil.affectedRows;
  },

  async remove(id) {
    const [hasil] = await pool.query("DELETE FROM sparepart WHERE id = ?", [
      id,
    ]);
    return hasil.affectedRows;
  },
};

module.exports = Sparepart;
