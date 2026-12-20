const Brand = require("../models/Brand");
const { balasError } = require("../utils/balasError");

exports.ambilSemua = async (req, res) => {
  try {
    res.json(await Brand.ambilSemua());
  } catch (err) {
    balasError(res, err);
  }
};

exports.tambah = async (req, res) => {
  if (!req.body.nama_brand) {
    return res.status(400).json({ pesan: "nama_brand wajib diisi" });
  }
  try {
    res.status(201).json(await Brand.tambah(req.body));
  } catch (err) {
    balasError(res, err, 400);
  }
};

exports.ubah = async (req, res) => {
  try {
    const jumlah = await Brand.ubah(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Brand tidak ditemukan" });
    res.json({ pesan: "Brand diubah" });
  } catch (err) {
    balasError(res, err, 400);
  }
};

exports.hapus = async (req, res) => {
  try {
    const jumlah = await Brand.hapus(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Brand tidak ditemukan" });
    res.json({ pesan: "Brand dihapus" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
