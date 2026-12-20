const { pool } = require("../config/db");

// Ubah "" (isian kosong) menjadi null
function kosongJadiNull(nilai) {
  if (nilai === "" || nilai === undefined) return null;
  return nilai;
}

const Casing = {
  // Ambil semua casing
  async ambilSemua() {
    const [rows] = await pool.query("SELECT * FROM casing ORDER BY id");
    return rows;
  },

  // Ambil satu casing berdasarkan id
  // db = pool -> bisa dipakai biasa atau di dalam transaksi
  async ambilSatu(id, db = pool) {
    const [rows] = await db.query("SELECT * FROM casing WHERE id = ?", [id]);
    return rows[0];
  },

  // Tambah casing baru
  async tambah(data, db = pool) {
    const sql = `
      INSERT INTO casing
        (no_seri, nama_casing, jenis_resin, tonage, ct, cv,
         berat_shoot, berat_pcs, sablon_cat_uv)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const nilai = [
      kosongJadiNull(data.no_seri),
      data.nama_casing,
      kosongJadiNull(data.jenis_resin),
      kosongJadiNull(data.tonage),
      kosongJadiNull(data.ct),
      kosongJadiNull(data.cv),
      kosongJadiNull(data.berat_shoot),
      kosongJadiNull(data.berat_pcs),
      kosongJadiNull(data.sablon_cat_uv),
    ];
    const [hasil] = await db.query(sql, nilai);
    return { id: hasil.insertId, ...data };
  },

  // Ubah casing
  // Ubah casing, sekaligus perbarui nama item milik casing ini
  async ubah(id, data) {
    const sql = `
      UPDATE casing SET
        no_seri = ?, nama_casing = ?, jenis_resin = ?, tonage = ?, ct = ?,
        cv = ?, berat_shoot = ?, berat_pcs = ?, sablon_cat_uv = ?
      WHERE id = ?
    `;
    const nilai = [
      kosongJadiNull(data.no_seri),
      data.nama_casing,
      kosongJadiNull(data.jenis_resin),
      kosongJadiNull(data.tonage),
      kosongJadiNull(data.ct),
      kosongJadiNull(data.cv),
      kosongJadiNull(data.berat_shoot),
      kosongJadiNull(data.berat_pcs),
      kosongJadiNull(data.sablon_cat_uv),
      id,
    ];
    const [hasil] = await pool.query(sql, nilai);

    // Nama item = nama casing + " " + nama warna
    await pool.query(
      `UPDATE item i
         JOIN warna w ON w.id = i.warna_id
          SET i.nama_item = CONCAT(?, ' ', w.warna)
        WHERE i.casing_id = ?`,
      [data.nama_casing, id],
    );

    return hasil.affectedRows;
  },

  // Hapus casing
  async hapus(id) {
    const [hasil] = await pool.query("DELETE FROM casing WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Casing;
