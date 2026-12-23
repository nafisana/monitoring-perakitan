const Sparepart = require("../models/Sparepart");
const { balasError } = require("../utils/balasError");
const { simpanGambar, hapusGambar } = require("../utils/gambar");

// Folder gambar sparepart di Cloudinary
const FOLDER_GAMBAR = "sparepart";

// Rapikan isi form: kode & nama huruf besar, ukuran apa adanya, kosong = null
function rapikan(body) {
  const teks = (nilai) => (nilai ? String(nilai).trim() : "");
  return {
    kode: teks(body.kode).toUpperCase(),
    nama_barang: teks(body.nama_barang).toUpperCase(),
    ukuran: teks(body.ukuran) || null,
  };
}

// GET /api/sparepart
exports.ambilSemua = async (req, res) => {
  try {
    res.json(await Sparepart.ambilSemua());
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/sparepart/:id
exports.ambilSatu = async (req, res) => {
  try {
    const data = await Sparepart.ambilSatu(req.params.id);
    if (!data)
      return res.status(404).json({ pesan: "Sparepart tidak ditemukan" });
    res.json(data);
  } catch (err) {
    balasError(res, err);
  }
};

// GET /api/sparepart/brand
// Pasangan sparepart_id + brand_id (untuk filter brand di halaman Sparepart)
exports.ambilSparepartBrand = async (req, res) => {
  try {
    res.json(await Sparepart.ambilSparepartBrand());
  } catch (err) {
    balasError(res, err);
  }
};

// POST /api/sparepart  (form-data: kode, nama_barang, ukuran, gambar[file])
exports.tambah = async (req, res) => {
  let gambarBaru = null;
  try {
    const data = rapikan(req.body);
    if (!data.kode || !data.nama_barang) {
      return res
        .status(400)
        .json({ pesan: "Kode dan nama barang wajib diisi" });
    }
    gambarBaru = await simpanGambar(req.file, FOLDER_GAMBAR);
    const id = await Sparepart.tambah({ ...data, gambar: gambarBaru });
    res.status(201).json({ pesan: "Sparepart ditambahkan", id });
  } catch (err) {
    await hapusGambar(gambarBaru); // data gagal disimpan, gambarnya tidak dipakai
    balasError(res, err);
  }
};

// PUT /api/sparepart/:id  (form-data: kode, nama_barang, ukuran, gambar[file], hapus_gambar=1)
// - kirim file gambar baru  -> gambar lama diganti
// - hapus_gambar = 1        -> gambar dihapus
// - tidak kirim keduanya    -> gambar lama tetap
exports.ubah = async (req, res) => {
  let gambarBaru = null;
  try {
    const lama = await Sparepart.ambilSatu(req.params.id);
    if (!lama) {
      return res.status(404).json({ pesan: "Sparepart tidak ditemukan" });
    }

    const data = rapikan(req.body);
    if (!data.kode || !data.nama_barang) {
      return res
        .status(400)
        .json({ pesan: "Kode dan nama barang wajib diisi" });
    }

    gambarBaru = await simpanGambar(req.file, FOLDER_GAMBAR);
    let gambar = lama.gambar;
    if (gambarBaru) gambar = gambarBaru;
    else if (req.body.hapus_gambar === "1") gambar = null;

    await Sparepart.ubah(req.params.id, { ...data, gambar });

    // Gambar lama dibuang kalau sudah tidak dipakai
    if (gambar !== lama.gambar) await hapusGambar(lama.gambar);
    res.json({ pesan: "Sparepart diubah" });
  } catch (err) {
    await hapusGambar(gambarBaru); // data gagal disimpan, gambarnya tidak dipakai
    balasError(res, err);
  }
};

// DELETE /api/sparepart/:id
exports.hapus = async (req, res) => {
  try {
    const lama = await Sparepart.ambilSatu(req.params.id);
    if (!lama)
      return res.status(404).json({ pesan: "Sparepart tidak ditemukan" });
    await Sparepart.hapus(req.params.id);
    await hapusGambar(lama.gambar);
    res.json({ pesan: "Sparepart dihapus" });
  } catch (err) {
    // Masih tercatat di komposisi produk
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        pesan: "Sparepart masih dipakai di produk. Hapus dulu dari produknya.",
      });
    }
    balasError(res, err);
  }
};
