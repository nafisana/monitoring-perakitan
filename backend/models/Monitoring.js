const { pool } = require("../config/db");
const Stok = require("./Stok");
const { ErrorPengguna } = require("../utils/balasError");

const Monitoring = {
  // Kekurangan casing untuk satu estimasi:
  //   stok saat ini − sisa kebutuhan rakit minggu ini − kebutuhan EO
  async ambilPerEstimasi(estimasi_marketing_id) {
    // 1. Ambil brand dari estimasi
    const [est] = await pool.query(
      "SELECT brand_id FROM estimasi_marketing WHERE id = ?",
      [estimasi_marketing_id],
    );
    if (est.length === 0) throw new ErrorPengguna("Estimasi tidak ditemukan");
    const { brand_id } = est[0];

    // 2. Stok saat ini per item (SO terakhir + terima − pakai)
    const stok = await Stok.ambilSaatIni(brand_id);

    // 3. Kebutuhan dari estimasi (baris ditolak tidak dihitung)
    const [keb] = await pool.query(
      `SELECT kp.item_id,
              SUM(kp.qty_per_karton * eo.rakit_minggu_depan)    AS keb_eo,
              SUM(kp.qty_per_karton * eo.rakit_sisa_minggu_ini) AS keb_minggu_ini
       FROM estimasi_order eo
       JOIN komposisi_produk kp ON kp.produk_id = eo.produk_id
       WHERE eo.estimasi_marketing_id = ? AND eo.status_ppic <> 'ditolak'
       GROUP BY kp.item_id`,
      [estimasi_marketing_id],
    );
    const peta = new Map(keb.map((k) => [k.item_id, k]));

    // 4. Gabungkan
    return stok.map((s) => {
      const k = peta.get(s.item_id);
      const keb_eo = Number(k ? k.keb_eo : 0);
      const keb_minggu_ini = Number(k ? k.keb_minggu_ini : 0);
      // Kebutuhan minggu ini yang sudah tercatat di penggunaan tidak dihitung lagi
      const sisa_keb_minggu_ini = Math.max(0, keb_minggu_ini - s.pakai);
      return {
        item_id: s.item_id,
        kode_item: s.kode_item,
        nama_item: s.nama_item,
        stok_pcs: s.stok_pcs,
        keb_minggu_ini,
        sisa_keb_minggu_ini,
        keb_eo,
        kekurangan: s.stok_pcs - sisa_keb_minggu_ini - keb_eo,
      };
    });
  },
};

module.exports = Monitoring;
