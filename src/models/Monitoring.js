const { pool } = require("../config/db");

const Monitoring = {
  // Monitoring satu estimasi: semua item brand itu + kebutuhan + stok
  async getByEstimasi(estimasi_marketing_id) {
    // 1. Ambil brand dari estimasi
    const [est] = await pool.query(
      "SELECT brand_id FROM estimasi_marketing WHERE id = ?",
      [estimasi_marketing_id],
    );
    if (est.length === 0) throw new Error("Estimasi tidak ditemukan");
    const { brand_id } = est[0];

    // 2. Semua item yang dipakai produk brand ini + kebutuhan + stok
    const [rows] = await pool.query(
      `SELECT
         i.id AS item_id, i.kode_item, i.nama_item, i.isi_packing,
         COALESCE(s.stok_packing, 0)   AS stok_packing,
         COALESCE(s.stok_ecer, 0)      AS stok_ecer,
         COALESCE(k.keb_eo, 0)         AS keb_eo,
         COALESCE(k.keb_minggu_ini, 0) AS keb_minggu_ini
       FROM (
         SELECT DISTINCT kp.item_id
         FROM produk p
         JOIN komposisi_produk kp ON kp.produk_id = p.id
         WHERE p.brand_id = ?
       ) bi
       JOIN item i ON i.id = bi.item_id
       -- stok casing sekarang
       LEFT JOIN stok s
         ON s.item_id = i.id AND s.brand_id = ?
       -- kebutuhan dari estimasi (baris ditolak tidak dihitung)
       LEFT JOIN (
         SELECT kp.item_id,
                SUM(kp.qty_per_karton * eo.rakit_minggu_depan)    AS keb_eo,
                SUM(kp.qty_per_karton * eo.rakit_sisa_minggu_ini) AS keb_minggu_ini
         FROM estimasi_order eo
         JOIN komposisi_produk kp ON kp.produk_id = eo.produk_id
         WHERE eo.estimasi_marketing_id = ? AND eo.status_ppic <> 'ditolak'
         GROUP BY kp.item_id
       ) k ON k.item_id = i.id
       ORDER BY i.nama_item`,
      [brand_id, brand_id, estimasi_marketing_id],
    );

    // 3. Hitung stok pcs dan stok akhir
    return rows.map((r) => {
      // total pcs = packing x isi packing + ecer
      const stok_pcs =
        Number(r.stok_packing) * (Number(r.isi_packing) || 0) +
        Number(r.stok_ecer);
      const keb_eo = Number(r.keb_eo);
      const keb_minggu_ini = Number(r.keb_minggu_ini);
      return {
        item_id: r.item_id,
        kode_item: r.kode_item,
        nama_item: r.nama_item,
        keb_eo,
        keb_minggu_ini,
        stok_pcs,
        stok_akhir: stok_pcs - keb_eo - keb_minggu_ini,
      };
    });
  },
};

module.exports = Monitoring;
