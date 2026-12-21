const Produk = require("../models/Produk");
const { balasError } = require("../utils/balasError");

// Cek isian wajib
function cekIsian(body) {
  if (!body.brand_id) return "brand_id wajib diisi";
  if (!body.kode_produk) return "kode_produk wajib diisi";
  if (!body.nama_produk) return "nama_produk wajib diisi";
  if (!(Number(body.isi_karton) >= 1))
    return "isi_karton wajib diisi, minimal 1";
  return null;
}

exports.ambilSemua = async (req, res) => {
  try {
    res.json(await Produk.ambilSemua());
  } catch (err) {
    balasError(res, err);
  }
};

exports.ambilSatu = async (req, res) => {
  try {
    const produk = await Produk.ambilSatu(req.params.id);
    if (!produk)
      return res.status(404).json({ pesan: "Produk tidak ditemukan" });
    res.json(produk);
  } catch (err) {
    balasError(res, err);
  }
};

exports.tambah = async (req, res) => {
  const salah = cekIsian(req.body);
  if (salah) return res.status(400).json({ pesan: salah });
  try {
    res.status(201).json(await Produk.tambah(req.body));
  } catch (err) {
    balasError(res, err, 400);
  }
};

exports.ubah = async (req, res) => {
  const salah = cekIsian(req.body);
  if (salah) return res.status(400).json({ pesan: salah });
  try {
    const jumlah = await Produk.ubah(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Produk tidak ditemukan" });
    res.json({ pesan: "Produk diubah" });
  } catch (err) {
    balasError(res, err, 400);
  }
};

exports.hapus = async (req, res) => {
  try {
    const jumlah = await Produk.hapus(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Produk tidak ditemukan" });
    res.json({ pesan: "Produk dihapus" });
  } catch (err) {
    balasError(res, err, 400);
  }
};
