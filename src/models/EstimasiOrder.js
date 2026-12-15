const { pool } = require("../config/db");

const EstimasiOrder = {
  // Daftar produk dalam satu estimasi
  async getByEstimasi(estimasi_marketing_id) {
    const [rows] = await pool.query(
      `
      SELECT eo.*, p.kode_produk, p.nama_produk
      FROM estimasi_order eo
      JOIN produk p ON p.id = eo.produk_id
      WHERE eo.estimasi_marketing_id = ?
      ORDER BY p.kode_produk
    `,
      [estimasi_marketing_id],
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await pool.query(
      "SELECT * FROM estimasi_order WHERE id = ?",
      [id],
    );
    return rows[0];
  },

  // Marketing menambah produk. Angka PPIC awalnya disamakan dengan marketing
  async tambah({ estimasi_marketing_id, produk_id, qty_marketing }) {
    const [hasil] = await pool.query(
      `INSERT INTO estimasi_order
         (estimasi_marketing_id, produk_id, qty_marketing, rakit_minggu_depan)
       VALUES (?, ?, ?, ?)`,
      [estimasi_marketing_id, produk_id, qty_marketing, qty_marketing],
    );
    return {
      id: hasil.insertId,
      estimasi_marketing_id,
      produk_id,
      qty_marketing,
    };
  },

  // PPIC menambah produk yang tidak diisi marketing.
  // Estimasi marketing = 0 (tampil "-"), langsung berstatus diterima.
  async tambahDariPpic({
    estimasi_marketing_id,
    produk_id,
    rakit_minggu_depan,
    rakit_sisa_minggu_ini,
    keterangan,
  }) {
    const [hasil] = await pool.query(
      `INSERT INTO estimasi_order
         (estimasi_marketing_id, produk_id, qty_marketing,
          rakit_minggu_depan, rakit_sisa_minggu_ini, keterangan, status_ppic)
       VALUES (?, ?, 0, ?, ?, ?, 'diterima')`,
      [
        estimasi_marketing_id,
        produk_id,
        rakit_minggu_depan,
        rakit_sisa_minggu_ini,
        keterangan || null,
      ],
    );
    return { id: hasil.insertId, estimasi_marketing_id, produk_id };
  },

  // Marketing mengubah angka (hanya saat draft)
  async updateMarketing(id, { qty_marketing }) {
    const [hasil] = await pool.query(
      "UPDATE estimasi_order SET qty_marketing = ?, rakit_minggu_depan = ? WHERE id = ?",
      [qty_marketing, qty_marketing, id],
    );
    return hasil.affectedRows;
  },

  // PPIC menyesuaikan angka + memberi status terima/tolak
  async updatePpic(
    id,
    { rakit_minggu_depan, rakit_sisa_minggu_ini, keterangan, status_ppic },
  ) {
    const [hasil] = await pool.query(
      `UPDATE estimasi_order
       SET rakit_minggu_depan = ?, rakit_sisa_minggu_ini = ?, keterangan = ?, status_ppic = ?
       WHERE id = ?`,
      [
        rakit_minggu_depan ?? 0,
        rakit_sisa_minggu_ini ?? 0,
        keterangan || null,
        status_ppic,
        id,
      ],
    );
    return hasil.affectedRows;
  },

  async remove(id) {
    const [hasil] = await pool.query(
      "DELETE FROM estimasi_order WHERE id = ?",
      [id],
    );
    return hasil.affectedRows;
  },
};

module.exports = EstimasiOrder;
