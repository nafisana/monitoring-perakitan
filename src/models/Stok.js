const { pool } = require("../config/db");

const Stok = {
  // Semua item yang dipakai produk brand ini + stok sekarang
  async getByBrand(brand_id) {
    const [rows] = await pool.query(
      `SELECT DISTINCT
         i.id AS item_id, i.kode_item, i.nama_item, i.isi_packing,
         COALESCE(s.stok_packing, 0) AS stok_packing,
         COALESCE(s.stok_ecer, 0)    AS stok_ecer,
         s.diubah_pada
       FROM produk p
       JOIN komposisi_produk kp ON kp.produk_id = p.id
       JOIN item i ON i.id = kp.item_id
       LEFT JOIN stok s ON s.item_id = i.id AND s.brand_id = p.brand_id
       WHERE p.brand_id = ?
       ORDER BY i.nama_item`,
      [brand_id],
    );
    return rows.map((r) => ({
      ...r,
      // total pcs = packing x isi packing + ecer
      stok_pcs: r.stok_packing * (r.isi_packing || 0) + r.stok_ecer,
    }));
  },

  // Simpan stok sekarang (kalau sudah ada, diganti)
  async simpan({ brand_id, item_id, stok_packing = 0, stok_ecer = 0 }) {
    await pool.query(
      `INSERT INTO stok (brand_id, item_id, stok_packing, stok_ecer)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         stok_packing = VALUES(stok_packing),
         stok_ecer    = VALUES(stok_ecer)`,
      [brand_id, item_id, stok_packing, stok_ecer],
    );
  },
};

module.exports = Stok;
