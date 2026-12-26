const { pool } = require("../config/db");
const Stok = require("./Stok");
const { ErrorPengguna } = require("../utils/balasError");

const Monitoring = {
  // Kekurangan casing untuk satu estimasi:
  //   kebutuhan EO = rakit minggu depan + sisa rakit minggu ini
  //   stok akhir   = stok saat ini − kebutuhan EO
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
              SUM(kp.qty_per_karton * eo.rakit_minggu_depan) AS keb_minggu_depan,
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
      const keb_minggu_depan = Number(k ? k.keb_minggu_depan : 0);
      const keb_minggu_ini = Number(k ? k.keb_minggu_ini : 0);
      // Kebutuhan minggu ini yang sudah tercatat di penggunaan tidak dihitung lagi
      const keb_eo = keb_minggu_depan + Math.max(0, keb_minggu_ini - s.pakai);
      return {
        item_id: s.item_id,
        kode_item: s.kode_item,
        nama_item: s.nama_item,
        stok_pcs: s.stok_pcs,
        keb_eo,
        stok_akhir: s.stok_pcs - keb_eo,
      };
    });
  },
};

module.exports = Monitoring;
