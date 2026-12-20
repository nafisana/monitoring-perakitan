const { pool } = require("../config/db");
const { ErrorPengguna } = require("../utils/balasError");

// Buat no. order otomatis, contoh: EO-JSPT-2612-001
async function buatNoOrder(brand_id, periode) {
  const [brand] = await pool.query(
    "SELECT nama_brand FROM brand WHERE id = ?",
    [brand_id],
  );
  if (!brand[0]) throw new ErrorPengguna("Brand tidak ditemukan");

  const kodeBrand = brand[0].nama_brand.replace(/\s+/g, "").toUpperCase(); // "JSP T" -> "JSPT"
  const tahunBulan = periode.slice(2, 4) + periode.slice(5, 7); // "2026-12-07" -> "2612"
  const awalan = `EO-${kodeBrand}-${tahunBulan}-`;

  // Revisi (-R1, -R2) tidak ikut dihitung
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS jumlah FROM estimasi_marketing WHERE no_order LIKE ? AND revisi_ke = 0",
    [awalan + "%"],
  );
  const urutan = String(rows[0].jumlah + 1).padStart(3, "0"); // 1 -> "001"
  return awalan + urutan;
}

const EstimasiMarketing = {
  // Daftar semua estimasi + nama brand
  async ambilSemua() {
    const [rows] = await pool.query(`
      SELECT em.*, b.nama_brand
      FROM estimasi_marketing em
      JOIN brand b ON b.id = em.brand_id
      ORDER BY em.periode DESC, em.id DESC
    `);
    return rows;
  },

  async ambilSatu(id) {
    const [rows] = await pool.query(
      `
      SELECT em.*, b.nama_brand
      FROM estimasi_marketing em
      JOIN brand b ON b.id = em.brand_id
      WHERE em.id = ?
    `,
      [id],
    );
    return rows[0];
  },

  // Aturan: satu periode, satu form aktif per brand
  // Mengembalikan form aktif (draft/dikirim) yang tanggalnya sama, kalau ada
  async cariFormAktif(brand_id, periode, periode_selesai) {
    const [rows] = await pool.query(
      `
      SELECT id, no_order, status FROM estimasi_marketing
      WHERE brand_id = ? AND periode = ? AND periode_selesai = ?
        AND status <> 'digantikan'
      LIMIT 1
    `,
      [brand_id, periode, periode_selesai],
    );
    return rows[0];
  },

  // Buat estimasi baru (status draft), periode diisi manual dari–sampai
  async tambah({ brand_id, periode, periode_selesai }) {
    const no_order = await buatNoOrder(brand_id, periode);
    const [hasil] = await pool.query(
      "INSERT INTO estimasi_marketing (no_order, periode, periode_selesai, brand_id) VALUES (?, ?, ?, ?)",
      [no_order, periode, periode_selesai, brand_id],
    );
    return {
      id: hasil.insertId,
      no_order,
      periode,
      periode_selesai,
      brand_id,
      status: "draft",
    };
  },

  // Buat revisi dari form yang sudah dikirim: salin kepala + semua produknya
  async buatRevisi(asal, alasan_revisi) {
    const revisi_ke = asal.revisi_ke + 1;
    const noAsli = asal.no_order.replace(/-R\d+$/, ""); // "EO-...-001-R1" -> "EO-...-001"
    const no_order = `${noAsli}-R${revisi_ke}`;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [hasil] = await conn.query(
        `INSERT INTO estimasi_marketing
           (no_order, periode, periode_selesai, brand_id, revisi_dari_id, revisi_ke, alasan_revisi)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          no_order,
          asal.periode,
          asal.periode_selesai,
          asal.brand_id,
          asal.id,
          revisi_ke,
          alasan_revisi,
        ],
      );
      const idBaru = hasil.insertId;

      // Salin produk + angka marketing. Hasil PPIC tidak ikut, karena PPIC harus cek ulang
      await conn.query(
        `INSERT INTO estimasi_order (estimasi_marketing_id, produk_id, qty_marketing, rakit_minggu_depan)
         SELECT ?, produk_id, qty_marketing, qty_marketing
         FROM estimasi_order WHERE estimasi_marketing_id = ?`,
        [idBaru, asal.id],
      );

      await conn.commit();
      return { id: idBaru, no_order, revisi_ke };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  // Revisi draft yang sedang dibuat dari form ini (kalau ada)
  async cariDraftRevisi(asal_id) {
    const [rows] = await pool.query(
      "SELECT id, no_order FROM estimasi_marketing WHERE revisi_dari_id = ? AND status = 'draft' LIMIT 1",
      [asal_id],
    );
    return rows[0];
  },

  // Marketing klik Kirim -> terkunci. Kalau ini revisi, form asalnya jadi 'digantikan'
  async kirim(id) {
    const estimasi = await this.ambilSatu(id);
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "UPDATE estimasi_marketing SET status = 'dikirim', dikirim_pada = NOW() WHERE id = ?",
        [id],
      );
      if (estimasi.revisi_dari_id) {
        await conn.query(
          "UPDATE estimasi_marketing SET status = 'digantikan' WHERE id = ?",
          [estimasi.revisi_dari_id],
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

  // PPIC klik "Terima form" -> marketing tahu sudah dilihat
  async terima(id) {
    const [hasil] = await pool.query(
      "UPDATE estimasi_marketing SET diterima_pada = NOW() WHERE id = ? AND diterima_pada IS NULL",
      [id],
    );
    return hasil.affectedRows;
  },

  // Sudah ada baris yang diberi ✓/✗ oleh PPIC?
  async sudahDiprosesPpic(id) {
    const [rows] = await pool.query(
      "SELECT COUNT(*) AS jumlah FROM estimasi_order WHERE estimasi_marketing_id = ? AND status_ppic <> 'menunggu'",
      [id],
    );
    return rows[0].jumlah > 0;
  },

  // Hapus estimasi beserta semua produknya (dipanggil hanya saat draft)
  async hapus(id) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "DELETE FROM estimasi_order WHERE estimasi_marketing_id = ?",
        [id],
      );
      const [hasil] = await conn.query(
        "DELETE FROM estimasi_marketing WHERE id = ?",
        [id],
      );
      await conn.commit();
      return hasil.affectedRows;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};

module.exports = EstimasiMarketing;
