const { pool } = require("../config/db");

const Produk = {
  // Ambil semua produk + nama brand-nya
  async ambilSemua() {
    const [rows] = await pool.query(`
      SELECT p.*, b.nama_brand
      FROM produk p
      JOIN brand b ON b.id = p.brand_id
      ORDER BY p.kode_produk
    `);
    return rows;
  },

  async ambilSatu(id) {
    const [rows] = await pool.query("SELECT * FROM produk WHERE id = ?", [id]);
    return rows[0];
  },

  async tambah({ brand_id, kode_produk, nama_produk, isi_karton }) {
    const [hasil] = await pool.query(
      `INSERT INTO produk (brand_id, kode_produk, nama_produk, isi_karton)
       VALUES (?, ?, ?, ?)`,
      [brand_id, kode_produk || null, nama_produk, isi_karton ?? null],
    );
    return {
      id: hasil.insertId,
      brand_id,
      kode_produk,
      nama_produk,
      isi_karton,
    };
  },

  async ubah(id, { brand_id, kode_produk, nama_produk, isi_karton }) {
    const [hasil] = await pool.query(
      `UPDATE produk SET brand_id = ?, kode_produk = ?, nama_produk = ?, isi_karton = ?
       WHERE id = ?`,
      [brand_id, kode_produk || null, nama_produk, isi_karton ?? null, id],
    );
    return hasil.affectedRows;
  },

  async hapus(id) {
    const [hasil] = await pool.query("DELETE FROM produk WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Produk;
