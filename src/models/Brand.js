const { pool } = require("../config/db");

const Brand = {
  async getAll() {
    const [rows] = await pool.query("SELECT * FROM brand ORDER BY nama_brand");
    return rows;
  },

  async create({ nama_brand }) {
    const [hasil] = await pool.query(
      "INSERT INTO brand (nama_brand) VALUES (?)",
      [nama_brand],
    );
    return { id: hasil.insertId, nama_brand };
  },

  async update(id, { nama_brand }) {
    const [hasil] = await pool.query(
      "UPDATE brand SET nama_brand = ? WHERE id = ?",
      [nama_brand, id],
    );
    return hasil.affectedRows;
  },

  async remove(id) {
    const [hasil] = await pool.query("DELETE FROM brand WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Brand;
