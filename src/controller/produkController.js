const Produk = require("../models/Produk");

// Cek isian wajib
function cekIsian(body) {
  if (!body.brand_id) return "brand_id wajib diisi";
  if (!body.nama_produk) return "nama_produk wajib diisi";
  return null;
}

exports.getAll = async (req, res) => {
  try {
    res.json(await Produk.getAll());
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const produk = await Produk.getById(req.params.id);
    if (!produk)
      return res.status(404).json({ pesan: "Produk tidak ditemukan" });
    res.json(produk);
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

exports.create = async (req, res) => {
  const salah = cekIsian(req.body);
  if (salah) return res.status(400).json({ pesan: salah });
  try {
    res.status(201).json(await Produk.create(req.body));
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

exports.update = async (req, res) => {
  const salah = cekIsian(req.body);
  if (salah) return res.status(400).json({ pesan: salah });
  try {
    const jumlah = await Produk.update(req.params.id, req.body);
    if (!jumlah)
      return res.status(404).json({ pesan: "Produk tidak ditemukan" });
    res.json({ pesan: "Produk diubah" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const jumlah = await Produk.remove(req.params.id);
    if (!jumlah)
      return res.status(404).json({ pesan: "Produk tidak ditemukan" });
    res.json({ pesan: "Produk dihapus" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
