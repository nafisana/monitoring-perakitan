const { pool } = require("../config/db");
const Item = require("../models/Item");
const Casing = require("../models/Casing");
const Warna = require("../models/Warna");
const { buatKodeItem } = require("../utils/kodeItem");

// ===== FUNGSI BANTU =====
// Dari casing_id + warna_id -> hitung kode_item dan nama_item
async function hitungKode(casing_id, warna_id, db = pool) {
  // 1. Ambil data casing
  const casing = await Casing.getById(casing_id, db);
  if (!casing) {
    throw new Error(`Casing dengan id ${casing_id} tidak ditemukan`);
  }

  // 2. Ambil data warna
  const listWarna = await Warna.getAll();
  const warna = listWarna.find((w) => w.id === Number(warna_id));
  if (!warna) {
    throw new Error(`Warna dengan id ${warna_id} tidak ditemukan`);
  }

  // 3. Hitung pakai rumus Excel
  return buatKodeItem(
    { no_seri: casing.no_seri, casing: casing.nama_casing, warna: warna.warna },
    listWarna,
  );
}

// ===== GET /api/items =====
// Lihat semua item
exports.getAll = async (req, res) => {
  try {
    const items = await Item.getAll();
    res.json(items);
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// ===== GET /api/items/casing-brand =====
// Pasangan casing_id + brand_id (untuk filter brand di halaman Casing)
exports.getCasingBrand = async (req, res) => {
  try {
    const rows = await Item.getCasingBrand();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// ===== POST /api/items/preview =====
// Hitung kode item saja, tidak disimpan
exports.preview = async (req, res) => {
  try {
    const { casing_id, warna_id } = req.body;
    const kode = await hitungKode(casing_id, warna_id);
    res.json(kode);
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// ===== POST /api/items =====
// Tambah warna baru untuk casing yang SUDAH ADA
exports.create = async (req, res) => {
  try {
    const { casing_id, warna_id, isi_packing } = req.body;
    const kode = await hitungKode(casing_id, warna_id);

    const itemBaru = await Item.create({
      casing_id,
      warna_id,
      isi_packing,
      kode_item: kode.kode_item,
      nama_item: kode.nama_item,
    });

    res.status(201).json(itemBaru);
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// ===== POST /api/items/casing-baru =====
// Tambah CASING BARU + item untuk tiap warna, sekaligus
exports.createDenganCasingBaru = async (req, res) => {
  // Pisahkan isi body: warna_ids & isi_packing untuk item, sisanya untuk casing
  const { warna_ids, isi_packing, ...dataCasing } = req.body;

  // Cek input wajib
  if (!dataCasing.nama_casing) {
    return res.status(400).json({ pesan: "nama_casing wajib diisi" });
  }
  if (!Array.isArray(warna_ids) || warna_ids.length === 0) {
    return res
      .status(400)
      .json({ pesan: "Pilih minimal satu warna (warna_ids)" });
  }

  // Ambil satu koneksi khusus untuk transaksi
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Langkah A: simpan casing
    const casingBaru = await Casing.create(dataCasing, conn);

    // Langkah B: buat item untuk tiap warna
    const itemsBaru = [];
    for (const warna_id of warna_ids) {
      const kode = await hitungKode(casingBaru.id, warna_id, conn);

      const itemBaru = await Item.create(
        {
          casing_id: casingBaru.id,
          warna_id,
          isi_packing,
          kode_item: kode.kode_item,
          nama_item: kode.nama_item,
        },
        conn,
      );

      itemsBaru.push(itemBaru);
    }

    // Semua berhasil -> simpan permanen
    await conn.commit();

    res.status(201).json({
      pesan: "Casing dan item berhasil disimpan",
      casing: casingBaru,
      items: itemsBaru,
    });
  } catch (err) {
    // Ada yang gagal -> batalkan semua
    await conn.rollback();
    res.status(400).json({ pesan: err.message });
  } finally {
    // Kembalikan koneksi ke pool
    conn.release();
  }
};

// ===== PUT /api/items/:id =====
// Ubah item, kode item dihitung ulang
exports.update = async (req, res) => {
  try {
    const { casing_id, warna_id, isi_packing } = req.body;
    const kode = await hitungKode(casing_id, warna_id);

    const jumlah = await Item.update(req.params.id, {
      casing_id,
      warna_id,
      isi_packing,
      kode_item: kode.kode_item,
      nama_item: kode.nama_item,
    });

    if (!jumlah) {
      return res.status(404).json({ pesan: "Item tidak ditemukan" });
    }
    res.json({ pesan: "Item diperbarui", ...kode });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// ===== PUT /api/items/casing/:casingId/isi-packing =====
// Ubah isi packing semua item (semua warna) dalam satu casing
exports.ubahIsiPacking = async (req, res) => {
  try {
    const nilai = req.body.isi_packing;
    const isiPacking = nilai === null || nilai === "" ? null : Number(nilai);

    if (
      isiPacking !== null &&
      (!Number.isInteger(isiPacking) || isiPacking <= 0)
    ) {
      return res
        .status(400)
        .json({ pesan: "Isi packing harus angka bulat lebih dari 0" });
    }

    // Casing tanpa item = tidak ada yang diubah, tetap dianggap berhasil
    const jumlah = await Item.ubahIsiPackingCasing(
      req.params.casingId,
      isiPacking,
    );
    res.json({ pesan: `Isi packing ${jumlah} item berhasil diubah` });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// ===== DELETE /api/items/:id =====
// Hapus item
exports.remove = async (req, res) => {
  try {
    const jumlah = await Item.remove(req.params.id);
    if (!jumlah) {
      return res.status(404).json({ pesan: "Item tidak ditemukan" });
    }
    res.json({ pesan: "Item dihapus" });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        pesan: "Item ini masih dipakai di komposisi produk",
      });
    }
    res.status(400).json({ pesan: err.message });
  }
};
