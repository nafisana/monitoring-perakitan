const { pool } = require("../config/db");

// Sparepart yang dipakai produk, qty dalam satu karton produk
const KomposisiSparepart = {
  // Semua baris, lengkap dengan kode, nama, dan ukuran sparepart
  async ambilSemua() {
    const [rows] = await pool.query(`
      SELECT ks.id, ks.produk_id, ks.sparepart_id, ks.qty_per_karton,
             s.kode, s.nama_barang, s.ukuran
      FROM komposisi_sparepart ks
      JOIN sparepart s ON s.id = ks.sparepart_id
      ORDER BY s.nama_barang
    `);
    return rows;
  },

  async tambah({ produk_id, sparepart_id, qty_per_karton }) {
    const [hasil] = await pool.query(
      "INSERT INTO komposisi_sparepart (produk_id, sparepart_id, qty_per_karton) VALUES (?, ?, ?)",
      [produk_id, sparepart_id, qty_per_karton],
    );
    return { id: hasil.insertId, produk_id, sparepart_id, qty_per_karton };
  },

  // Yang biasa diubah hanya jumlah per karton
  async ubah(id, { qty_per_karton }) {
    const [hasil] = await pool.query(
      "UPDATE komposisi_sparepart SET qty_per_karton = ? WHERE id = ?",
      [qty_per_karton, id],
    );
    return hasil.affectedRows;
  },

  async hapus(id) {
    const [hasil] = await pool.query(
      "DELETE FROM komposisi_sparepart WHERE id = ?",
      [id],
    );
    return hasil.affectedRows;
  },
};

module.exports = KomposisiSparepart;
