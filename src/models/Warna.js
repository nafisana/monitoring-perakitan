const { pool } = require("../config/db");

const Warna = {
  // Ambil semua warna
  async getAll() {
    const [rows] = await pool.query("SELECT * FROM warna ORDER BY id");
    return rows;
  },

  // Tambah warna baru
  async create({ warna, kode_warna }) {
    const [hasil] = await pool.query(
      "INSERT INTO warna (warna, kode_warna) VALUES (?, ?)",
      [warna, kode_warna],
    );
    return { id: hasil.insertId, warna, kode_warna };
  },

  // Ubah warna berdasarkan id
  async update(id, { warna, kode_warna }) {
    const [hasil] = await pool.query(
      "UPDATE warna SET warna = ?, kode_warna = ? WHERE id = ?",
      [warna, kode_warna, id],
    );
    return hasil.affectedRows;
  },

  // Hapus warna berdasarkan id
  async remove(id) {
    const [hasil] = await pool.query("DELETE FROM warna WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Warna;
