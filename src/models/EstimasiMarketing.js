const { pool } = require("../config/db");

// Buat no. order otomatis, contoh: EO-JSPT-2612-001
async function buatNoOrder(brand_id, periode) {
  const [brand] = await pool.query(
    "SELECT nama_brand FROM brand WHERE id = ?",
    [brand_id],
  );
  if (!brand[0]) throw new Error("Brand tidak ditemukan");

  const kodeBrand = brand[0].nama_brand.replace(/\s+/g, "").toUpperCase(); // "JSP T" -> "JSPT"
  const tahunBulan = periode.slice(2, 4) + periode.slice(5, 7); // "2026-12-07" -> "2612"
  const awalan = `EO-${kodeBrand}-${tahunBulan}-`;

  const [rows] = await pool.query(
    "SELECT COUNT(*) AS jumlah FROM estimasi_marketing WHERE no_order LIKE ?",
    [awalan + "%"],
  );
  const urutan = String(rows[0].jumlah + 1).padStart(3, "0"); // 1 -> "001"
  return awalan + urutan;
}

const EstimasiMarketing = {
  // Daftar semua estimasi + nama brand
  async getAll() {
    const [rows] = await pool.query(`
      SELECT em.*, b.nama_brand
      FROM estimasi_marketing em
      JOIN brand b ON b.id = em.brand_id
      ORDER BY em.periode DESC, em.id DESC
    `);
    return rows;
  },

  async getById(id) {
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

  // Buat estimasi baru (status draft)
  async create({ brand_id, periode }) {
    const no_order = await buatNoOrder(brand_id, periode);
    const [hasil] = await pool.query(
      "INSERT INTO estimasi_marketing (no_order, periode, brand_id) VALUES (?, ?, ?)",
      [no_order, periode, brand_id],
    );
    return { id: hasil.insertId, no_order, periode, brand_id, status: "draft" };
  },

  // Marketing klik Kirim -> terkunci
  async kirim(id) {
    const [hasil] = await pool.query(
      "UPDATE estimasi_marketing SET status = 'dikirim', dikirim_pada = NOW() WHERE id = ?",
      [id],
    );
    return hasil.affectedRows;
  },

  // Hapus estimasi beserta semua produknya (dipanggil hanya saat draft)
  async remove(id) {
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
