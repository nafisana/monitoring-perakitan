const { pool } = require("../config/db");

const Brand = {
  async ambilSemua() {
    const [rows] = await pool.query("SELECT * FROM brand ORDER BY nama_brand");
    return rows;
  },

  async tambah({ nama_brand }) {
    const [hasil] = await pool.query(
      "INSERT INTO brand (nama_brand) VALUES (?)",
      [nama_brand],
    );
    return { id: hasil.insertId, nama_brand };
  },

  async ubah(id, { nama_brand }) {
    const [hasil] = await pool.query(
      "UPDATE brand SET nama_brand = ? WHERE id = ?",
      [nama_brand, id],
    );
    return hasil.affectedRows;
  },

  async hapus(id) {
    const [hasil] = await pool.query("DELETE FROM brand WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Brand;
