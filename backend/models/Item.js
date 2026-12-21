const { pool } = require("../config/db");

const Item = {
  // Ambil semua item + nama casing & warna (JOIN)
  async ambilSemua() {
    const sql = `
      SELECT item.*, casing.no_seri, casing.nama_casing, warna.warna, warna.kode_warna
      FROM item
      JOIN casing ON casing.id = item.casing_id
      JOIN warna  ON warna.id  = item.warna_id
      ORDER BY warna.warna
    `;
    const [rows] = await pool.query(sql);
    return rows;
  },

  // Tambah item baru
  async tambah(data, db = pool) {
    const sql = `
      INSERT INTO item (casing_id, warna_id, kode_item, nama_item, isi_packing)
      VALUES (?, ?, ?, ?, ?)
    `;
    const nilai = [
      data.casing_id,
      data.warna_id,
      data.kode_item,
      data.nama_item,
      data.isi_packing ?? null,
    ];
    const [hasil] = await db.query(sql, nilai);
    return { id: hasil.insertId, ...data };
  },

  // Ubah item
  async ubah(id, data) {
    const sql = `
      UPDATE item SET casing_id = ?, warna_id = ?, kode_item = ?, nama_item = ?, isi_packing = ?
      WHERE id = ?
    `;
    const nilai = [
      data.casing_id,
      data.warna_id,
      data.kode_item,
      data.nama_item,
      data.isi_packing ?? null,
      id,
    ];
    const [hasil] = await pool.query(sql, nilai);
    return hasil.affectedRows;
  },

  // Casing apa saja yang dipakai tiap brand
  // (dilihat dari komposisi produk: produk punya brand, komposisi punya item)
  async ambilCasingBrand() {
    const sql = `
      SELECT DISTINCT item.casing_id, produk.brand_id
      FROM komposisi_produk
      JOIN item   ON item.id   = komposisi_produk.item_id
      JOIN produk ON produk.id = komposisi_produk.produk_id
    `;
    const [rows] = await pool.query(sql);
    return rows;
  },

  // Ubah isi packing SEMUA item dalam satu casing
  // (isi packing tiap warna sama, diubah lewat "Ubah casing")
  async ubahIsiPackingCasing(casingId, isiPacking) {
    const [hasil] = await pool.query(
      "UPDATE item SET isi_packing = ? WHERE casing_id = ?",
      [isiPacking, casingId],
    );
    return hasil.affectedRows; // jumlah item yang diubah
  },

  // Hapus item
  async hapus(id) {
    const [hasil] = await pool.query("DELETE FROM item WHERE id = ?", [id]);
    return hasil.affectedRows;
  },
};

module.exports = Item;
