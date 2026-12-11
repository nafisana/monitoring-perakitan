const { pool } = require("../config/db");

const Komposisi = {
  // Ambil komposisi satu produk, lengkap dengan kode & nama item
  async getByProduk(produk_id) {
    const [rows] = await pool.query(
      `
      SELECT k.id, k.produk_id, k.item_id, k.qty_per_karton,
             i.kode_item, i.nama_item
      FROM komposisi_produk k
      JOIN item i ON i.id = k.item_id
      WHERE k.produk_id = ?
      ORDER BY i.nama_item
    `,
      [produk_id],
    );
    return rows;
  },

  async create({ produk_id, item_id, qty_per_karton }) {
    const [hasil] = await pool.query(
      "INSERT INTO komposisi_produk (produk_id, item_id, qty_per_karton) VALUES (?, ?, ?)",
      [produk_id, item_id, qty_per_karton],
    );
    return { id: hasil.insertId, produk_id, item_id, qty_per_karton };
  },

  // Yang biasa diubah hanya jumlah per karton
  async update(id, { qty_per_karton }) {
    const [hasil] = await pool.query(
      "UPDATE komposisi_produk SET qty_per_karton = ? WHERE id = ?",
      [qty_per_karton, id],
    );
    return hasil.affectedRows;
  },

  async remove(id) {
    const [hasil] = await pool.query(
      "DELETE FROM komposisi_produk WHERE id = ?",
      [id],
    );
    return hasil.affectedRows;
  },
};

module.exports = Komposisi;
