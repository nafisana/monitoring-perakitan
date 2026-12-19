// Simpan di: src/controller/sparepartController.js
const path = require("path");
const fs = require("fs");
const Sparepart = require("../models/Sparepart");

// Rapikan isi form: kode & nama huruf besar, ukuran apa adanya, kosong = null
function rapikan(body) {
  const teks = (nilai) => (nilai ? String(nilai).trim() : "");
  return {
    kode: teks(body.kode).toUpperCase(),
    nama_barang: teks(body.nama_barang).toUpperCase(),
    ukuran: teks(body.ukuran) || null,
  };
}

// Alamat gambar yang disimpan di database, contoh: /uploads/sparepart/123.jpg
function alamatGambar(file) {
  return file ? `/uploads/sparepart/${file.filename}` : null;
}

// Hapus file gambar dari folder public (kalau ada)
function hapusFile(alamat) {
  if (!alamat) return;
  fs.unlink(path.join(__dirname, "../../public", alamat), () => {});
}

function pesanDuplikat(res) {
  return res.status(409).json({ pesan: "Kode sparepart sudah dipakai" });
}

// GET /api/sparepart
exports.getAll = async (req, res) => {
  try {
    res.json(await Sparepart.getAll());
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// GET /api/sparepart/:id
exports.getById = async (req, res) => {
  try {
    const data = await Sparepart.getById(req.params.id);
    if (!data)
      return res.status(404).json({ pesan: "Sparepart tidak ditemukan" });
    res.json(data);
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// POST /api/sparepart  (form-data: kode, nama_barang, ukuran, gambar[file])
exports.create = async (req, res) => {
  const gambarBaru = alamatGambar(req.file);
  try {
    const data = rapikan(req.body);
    if (!data.kode || !data.nama_barang) {
      hapusFile(gambarBaru);
      return res
        .status(400)
        .json({ pesan: "Kode dan nama barang wajib diisi" });
    }
    const id = await Sparepart.create({ ...data, gambar: gambarBaru });
    res.status(201).json({ pesan: "Sparepart ditambahkan", id });
  } catch (err) {
    hapusFile(gambarBaru);
    if (err.code === "ER_DUP_ENTRY") return pesanDuplikat(res);
    res.status(500).json({ pesan: err.message });
  }
};

// PUT /api/sparepart/:id  (form-data: kode, nama_barang, ukuran, gambar[file], hapus_gambar=1)
// - kirim file gambar baru  -> gambar lama diganti
// - hapus_gambar = 1        -> gambar dihapus
// - tidak kirim keduanya    -> gambar lama tetap
exports.update = async (req, res) => {
  const gambarBaru = alamatGambar(req.file);
  try {
    const lama = await Sparepart.getById(req.params.id);
    if (!lama) {
      hapusFile(gambarBaru);
      return res.status(404).json({ pesan: "Sparepart tidak ditemukan" });
    }

    const data = rapikan(req.body);
    if (!data.kode || !data.nama_barang) {
      hapusFile(gambarBaru);
      return res
        .status(400)
        .json({ pesan: "Kode dan nama barang wajib diisi" });
    }

    let gambar = lama.gambar;
    if (gambarBaru) gambar = gambarBaru;
    else if (req.body.hapus_gambar === "1") gambar = null;

    await Sparepart.update(req.params.id, { ...data, gambar });

    // File lama dibuang kalau sudah tidak dipakai
    if (gambar !== lama.gambar) hapusFile(lama.gambar);
    res.json({ pesan: "Sparepart diubah" });
  } catch (err) {
    hapusFile(gambarBaru);
    if (err.code === "ER_DUP_ENTRY") return pesanDuplikat(res);
    res.status(500).json({ pesan: err.message });
  }
};

// DELETE /api/sparepart/:id
exports.remove = async (req, res) => {
  try {
    const lama = await Sparepart.getById(req.params.id);
    if (!lama)
      return res.status(404).json({ pesan: "Sparepart tidak ditemukan" });
    await Sparepart.remove(req.params.id);
    hapusFile(lama.gambar);
    res.json({ pesan: "Sparepart dihapus" });
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};
