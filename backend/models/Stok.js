const { pool } = require("../config/db");
const { ErrorPengguna } = require("../utils/balasError");

// Daftar item yang dipakai produk brand ini (dasar semua tabel stok)
const SQL_ITEM_BRAND = `
  SELECT DISTINCT kp.item_id
  FROM produk p
  JOIN komposisi_produk kp ON kp.produk_id = p.id
  WHERE p.brand_id = ?`;

const Stok = {
  // ------------------------------------------------------------
  // Hitung stok per item:
  //   SO terakhir brand ini (tanggal_so < soSebelum) — SO baru menggantikan
  //   SO lama sepenuhnya; item yang tidak ada di SO itu dihitung 0
  //   + penerimaan − penggunaan sesudah tanggal SO itu, s/d mutasiSampai
  // Dipakai untuk:
  //   - stok saat ini       → soSebelum & mutasiSampai = '9999-12-31'
  //   - stok sistem saat SO → soSebelum = tanggal SO, mutasiSampai = tanggal SO
  // ------------------------------------------------------------
  async hitung(brand_id, soSebelum, mutasiSampai, db = pool) {
    // 1. Tanggal SO terakhir brand ini sebelum batas (null kalau belum pernah SO)
    const [so] = await db.query(
      `SELECT DATE_FORMAT(MAX(tanggal_so), '%Y-%m-%d') AS tgl
       FROM stok_so WHERE brand_id = ? AND tanggal_so < ?`,
      [brand_id, soSebelum],
    );
    const tanggal_so = so[0].tgl;

    // 2. Isi SO itu + mutasi sesudahnya, per item
    const [rows] = await db.query(
      `SELECT
         i.id AS item_id, i.kode_item, i.nama_item, i.isi_packing,
         COALESCE(s.so_pcs, 0) AS so_pcs,
         COALESCE(SUM(CASE WHEN m.jenis = 'terima' THEN m.qty END), 0) AS terima,
         COALESCE(SUM(CASE WHEN m.jenis = 'pakai'  THEN m.qty END), 0) AS pakai
       FROM (${SQL_ITEM_BRAND}) bi
       JOIN item i ON i.id = bi.item_id
       LEFT JOIN stok_so s
         ON s.brand_id = ? AND s.item_id = i.id AND s.tanggal_so = ?
       LEFT JOIN stok_mutasi m
         ON m.brand_id = ? AND m.item_id = i.id
        AND m.tanggal > ? AND m.tanggal <= ?
       GROUP BY i.id, i.kode_item, i.nama_item, i.isi_packing, s.so_pcs
       ORDER BY i.nama_item`,
      [
        brand_id,
        brand_id,
        tanggal_so, // null = belum pernah SO, tidak ada yang cocok -> 0
        brand_id,
        tanggal_so || "1900-01-01",
        mutasiSampai,
      ],
    );
    return rows.map((r) => {
      const so_pcs = Number(r.so_pcs);
      const terima = Number(r.terima);
      const pakai = Number(r.pakai);
      return {
        item_id: r.item_id,
        kode_item: r.kode_item,
        nama_item: r.nama_item,
        isi_packing: Number(r.isi_packing) || 0,
        tanggal_so,
        so_pcs,
        terima,
        pakai,
        stok_pcs: so_pcs + terima - pakai,
      };
    });
  },

  // Tab Stok Casing: stok saat ini
  async ambilSaatIni(brand_id) {
    return Stok.hitung(brand_id, "9999-12-31", "9999-12-31");
  },

  // Tanggal SO terakhir brand ini (null kalau belum pernah SO)
  async ambilTanggalSOTerakhir(brand_id, db = pool) {
    const [rows] = await db.query(
      "SELECT DATE_FORMAT(MAX(tanggal_so), '%Y-%m-%d') AS tgl FROM stok_so WHERE brand_id = ?",
      [brand_id],
    );
    return rows[0].tgl;
  },

  // Riwayat SO: semua tanggal SO brand ini, terbaru di atas
  async ambilDaftarTanggalSO(brand_id) {
    const [rows] = await pool.query(
      `SELECT DISTINCT DATE_FORMAT(tanggal_so, '%Y-%m-%d') AS tgl
       FROM stok_so WHERE brand_id = ?
       ORDER BY tgl DESC`,
      [brand_id],
    );
    return rows.map((r) => r.tgl);
  },

  // Riwayat SO: isi SO satu tanggal, termasuk item yang sekarang
  // sudah tidak dipakai produk brand ini
  async ambilRiwayatSO(brand_id, tanggal_so) {
    const [rows] = await pool.query(
      `SELECT s.item_id, i.kode_item, i.nama_item,
              s.so_packing, s.so_ecer, s.so_pcs
       FROM stok_so s
       JOIN item i ON i.id = s.item_id
       WHERE s.brand_id = ? AND s.tanggal_so = ?
       ORDER BY i.nama_item`,
      [brand_id, tanggal_so],
    );
    return rows;
  },

  // Pop up Input SO: stok sistem per tanggal SO + isian SO (kalau sudah ada)
  async ambilFormSO(brand_id, tanggal_so) {
    const sistem = await Stok.hitung(brand_id, tanggal_so, tanggal_so);
    const [isian] = await pool.query(
      `SELECT item_id, so_packing, so_ecer, so_pcs
       FROM stok_so WHERE brand_id = ? AND tanggal_so = ?`,
      [brand_id, tanggal_so],
    );
    const peta = new Map(isian.map((r) => [r.item_id, r]));
    return sistem.map((r) => {
      const so = peta.get(r.item_id);
      return {
        item_id: r.item_id,
        kode_item: r.kode_item,
        nama_item: r.nama_item,
        isi_packing: r.isi_packing,
        stok_sistem: r.stok_pcs,
        so_packing: so ? so.so_packing : null,
        so_ecer: so ? so.so_ecer : null,
        so_pcs: so ? so.so_pcs : null,
      };
    });
  },

  // Simpan SO satu tanggal (semua item sekaligus)
  // baris: [{ item_id, so_packing, so_ecer }]
  async simpanSO(brand_id, tanggal_so, baris, oleh) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // SO lama terkunci: tidak boleh simpan kalau sudah ada SO yang lebih baru
      const terakhir = await Stok.ambilTanggalSOTerakhir(brand_id, conn);
      if (terakhir && String(terakhir) > String(tanggal_so)) {
        throw new ErrorPengguna(
          `Sudah ada SO tanggal ${terakhir}. SO yang lebih lama tidak bisa diubah.`,
        );
      }

      for (const b of baris) {
        const [it] = await conn.query(
          "SELECT isi_packing FROM item WHERE id = ?",
          [b.item_id],
        );
        if (it.length === 0)
          throw new ErrorPengguna(`Item ${b.item_id} tidak ditemukan`);
        const packing = Number(b.so_packing) || 0;
        const ecer = Number(b.so_ecer) || 0;
        const pcs = packing * (Number(it[0].isi_packing) || 0) + ecer;

        await conn.query(
          `INSERT INTO stok_so
             (brand_id, item_id, tanggal_so, so_packing, so_ecer, so_pcs, diubah_oleh)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             so_packing  = VALUES(so_packing),
             so_ecer     = VALUES(so_ecer),
             so_pcs      = VALUES(so_pcs),
             diubah_oleh = VALUES(diubah_oleh)`,
          [brand_id, b.item_id, tanggal_so, packing, ecer, pcs, oleh],
        );
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  // Tab Keluar Masuk Casing: isi tabel satu periode untuk satu jenis
  async ambilMutasi(brand_id, dari, sampai, jenis) {
    const [rows] = await pool.query(
      `SELECT item_id, DATE_FORMAT(tanggal, '%Y-%m-%d') AS tanggal, shift, qty
       FROM stok_mutasi
       WHERE brand_id = ? AND jenis = ? AND tanggal BETWEEN ? AND ?`,
      [brand_id, jenis, dari, sampai],
    );
    return rows;
  },

  // Simpan banyak sel sekaligus. qty kosong / 0 = hapus sel itu.
  // baris: [{ item_id, tanggal, shift, qty }]
  async simpanMutasi(brand_id, jenis, baris) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const b of baris) {
        const qty = Number(b.qty) || 0;
        if (qty === 0) {
          await conn.query(
            `DELETE FROM stok_mutasi
             WHERE brand_id = ? AND item_id = ? AND tanggal = ? AND shift = ? AND jenis = ?`,
            [brand_id, b.item_id, b.tanggal, b.shift, jenis],
          );
        } else {
          await conn.query(
            `INSERT INTO stok_mutasi (brand_id, item_id, tanggal, shift, jenis, qty)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE qty = VALUES(qty)`,
            [brand_id, b.item_id, b.tanggal, b.shift, jenis, qty],
          );
        }
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};

module.exports = Stok;
