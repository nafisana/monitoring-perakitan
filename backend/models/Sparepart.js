const { pool } = require("../config/db");

const KOLOM = "id, kode, nama_barang, ukuran, gambar";

const Sparepart = {
  async ambilSemua() {
    const [rows] = await pool.query(
      `SELECT ${KOLOM} FROM sparepart ORDER BY nama_barang, kode`,
    );
    return rows;
  },

  async ambilSatu(id) {
    const [rows] = await pool.query(
      `SELECT ${KOLOM} FROM sparepart WHERE id = ?`,
      [id],
    );
    return rows[0];
  },

  // Sparepart apa saja yang dipakai tiap brand
  // (dilihat dari komposisi sparepart: produk punya brand)
  async ambilSparepartBrand() {
    const sql = `
      SELECT DISTINCT komposisi_sparepart.sparepart_id, produk.brand_id
      FROM komposisi_sparepart
      JOIN produk ON produk.id = komposisi_sparepart.produk_id
    `;
    const [rows] = await pool.query(sql);
    return rows;
  },

  async tambah({ kode, nama_barang, ukuran, gambar }) {
    const [hasil] = await pool.query(
      "INSERT INTO sparepart (kode, nama_barang, ukuran, gambar) VALUES (?, ?, ?, ?)",
      [kode, nama_barang, ukuran, gambar],
    );
    return hasil.insertId;
  },

  async ubah(id, { kode, nama_barang, ukuran, gambar }) {
    const [hasil] = await pool.query(
      "UPDATE sparepart SET kode = ?, nama_barang = ?, ukuran = ?, gambar = ? WHERE id = ?",
      [kode, nama_barang, ukuran, gambar, id],
    );
    return hasil.affectedRows;
  },

  async hapus(id) {
    const [hasil] = await pool.query("DELETE FROM sparepart WHERE id = ?", [
      id,
    ]);
    return hasil.affectedRows;
  },
};

module.exports = Sparepart;
