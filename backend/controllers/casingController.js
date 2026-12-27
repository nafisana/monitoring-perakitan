const Casing = require("../models/Casing");
const PoMesin = require("../models/PoMesin");
const { balasError } = require("../utils/balasError");

exports.ambilSemua = async (req, res) => {
  try {
    res.json(await Casing.ambilSemua());
  } catch (err) {
    balasError(res, err);
  }
};

exports.ambilSatu = async (req, res) => {
  try {
    const data = await Casing.ambilSatu(req.params.id);
    if (!data) return res.status(404).json({ pesan: "Casing tidak ditemukan" });
    res.json(data);
  } catch (err) {
    balasError(res, err);
  }
};

exports.tambah = async (req, res) => {
  try {
    if (!req.body.nama_casing) {
      return res.status(400).json({ pesan: "nama_casing wajib diisi" });
    }
    res.status(201).json(await Casing.tambah(req.body));
  } catch (err) {
    balasError(res, err, 400);
  }
};

exports.ubah = async (req, res) => {
  try {
    await PoMesin.kunciPoLewat(req.params.id); // PO lama tetap memakai data casing lama
    const jumlah = await Casing.ubah(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Casing tidak ditemukan" });
    res.json({ pesan: "Casing diperbarui" });
  } catch (err) {
    balasError(res, err, 400);
  }
};

exports.hapus = async (req, res) => {
  try {
    const jumlah = await Casing.hapus(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Casing tidak ditemukan" });
    res.json({ pesan: "Casing dihapus" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
