const { pool } = require("../config/db");

const Kebutuhan = {
  // Kebutuhan per item untuk satu estimasi
  async ambilPerEstimasi(estimasi_marketing_id) {
    const [rows] = await pool.query(
      `SELECT
         i.id AS item_id,
         i.kode_item,
         i.nama_item,
         SUM(kp.qty_per_karton * eo.rakit_minggu_depan)    AS keb_eo,
         SUM(kp.qty_per_karton * eo.rakit_sisa_minggu_ini) AS keb_minggu_ini
       FROM estimasi_order eo
       JOIN komposisi_produk kp ON kp.produk_id = eo.produk_id
       JOIN item i              ON i.id = kp.item_id
       WHERE eo.estimasi_marketing_id = ?
         AND eo.status_ppic <> 'ditolak'
       GROUP BY i.id, i.kode_item, i.nama_item
       ORDER BY i.nama_item`,
      [estimasi_marketing_id],
    );
    return rows.map((r) => ({
      ...r,
      keb_eo: Number(r.keb_eo),
      keb_minggu_ini: Number(r.keb_minggu_ini),
    }));
  },
};

module.exports = Kebutuhan;
