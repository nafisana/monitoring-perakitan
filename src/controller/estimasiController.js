const EstimasiMarketing = require("../models/EstimasiMarketing");
const EstimasiOrder = require("../models/EstimasiOrder");

// Fungsi bantu: cek estimasi ada & masih draft
async function cekMasihDraft(estimasi_id) {
  const estimasi = await EstimasiMarketing.getById(estimasi_id);
  if (!estimasi) throw new Error("Estimasi tidak ditemukan");
  if (estimasi.status !== "draft")
    throw new Error("Estimasi sudah dikirim, tidak bisa diubah");
  return estimasi;
}

// GET /api/estimasi
exports.getAll = async (req, res) => {
  try {
    res.json(await EstimasiMarketing.getAll());
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// GET /api/estimasi/:id  -> kepala + daftar produk (+ produk versi sebelumnya kalau revisi)
exports.getById = async (req, res) => {
  try {
    const estimasi = await EstimasiMarketing.getById(req.params.id);
    if (!estimasi)
      return res.status(404).json({ pesan: "Estimasi tidak ditemukan" });
    estimasi.produk = await EstimasiOrder.getByEstimasi(req.params.id);
    // Untuk highlight perubahan: "Qty 5.000 -> 6.000"
    estimasi.produk_sebelumnya = estimasi.revisi_dari_id
      ? await EstimasiOrder.getByEstimasi(estimasi.revisi_dari_id)
      : [];
    res.json(estimasi);
  } catch (err) {
    res.status(500).json({ pesan: err.message });
  }
};

// POST /api/estimasi  -> buat estimasi baru (no. order otomatis)
exports.create = async (req, res) => {
  const { brand_id, periode, periode_selesai } = req.body;
  if (!brand_id || !periode || !periode_selesai) {
    return res
      .status(400)
      .json({ pesan: "Brand, periode dari dan sampai wajib diisi" });
  }
  if (periode_selesai < periode) {
    return res
      .status(400)
      .json({ pesan: "Tanggal sampai tidak boleh sebelum tanggal dari" });
  }
  try {
    // Satu periode, satu form aktif per brand
    const aktif = await EstimasiMarketing.cariFormAktif(
      brand_id,
      periode,
      periode_selesai,
    );
    if (aktif) {
      return res.status(409).json({
        pesan:
          aktif.status === "dikirim"
            ? `Periode ini sudah ada form terkirim (${aktif.no_order}). Buka form itu lalu klik Buat Revisi.`
            : `Periode ini sudah ada draft (${aktif.no_order}). Lanjutkan draft itu.`,
        estimasi_id: aktif.id,
      });
    }
    res.status(201).json(await EstimasiMarketing.create(req.body));
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// PUT /api/estimasi/:id/kirim  -> marketing kirim, lalu terkunci
exports.kirim = async (req, res) => {
  try {
    await cekMasihDraft(req.params.id);
    await EstimasiMarketing.kirim(req.params.id);
    res.json({ pesan: "Estimasi berhasil dikirim" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// POST /api/estimasi/:id/produk  -> marketing tambah produk
exports.tambahProduk = async (req, res) => {
  try {
    await cekMasihDraft(req.params.id);
    const baru = await EstimasiOrder.tambah({
      estimasi_marketing_id: req.params.id,
      produk_id: req.body.produk_id,
      qty_marketing: req.body.qty_marketing ?? 0,
    });
    res.status(201).json(baru);
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// POST /api/estimasi/:id/ppic  -> PPIC tambah produk yang tidak diisi marketing
exports.tambahPpic = async (req, res) => {
  try {
    // 1. Hanya estimasi yang sudah dikirim
    const estimasi = await EstimasiMarketing.getById(req.params.id);
    if (!estimasi)
      return res.status(404).json({ pesan: "Estimasi tidak ditemukan" });
    if (estimasi.status !== "dikirim") {
      return res
        .status(400)
        .json({
          pesan: "Hanya form yang sedang berlaku yang bisa ditambah PPIC",
        });
    }

    // 2. Produk wajib, dan minimal satu angka rakit diisi
    const produk_id = req.body.produk_id;
    const rakit_minggu_depan = Number(req.body.rakit_minggu_depan) || 0;
    const rakit_sisa_minggu_ini = Number(req.body.rakit_sisa_minggu_ini) || 0;
    if (!produk_id)
      return res.status(400).json({ pesan: "Produk wajib dipilih" });
    if (rakit_minggu_depan === 0 && rakit_sisa_minggu_ini === 0) {
      return res.status(400).json({ pesan: "Isi minimal satu angka rakit" });
    }

    // 3. Simpan
    const baru = await EstimasiOrder.tambahDariPpic({
      estimasi_marketing_id: req.params.id,
      produk_id,
      rakit_minggu_depan,
      rakit_sisa_minggu_ini,
      keterangan: (req.body.keterangan || "").trim(),
    });
    res.status(201).json(baru);
  } catch (err) {
    // Produk sudah ada di form ini (UNIQUE estimasi_marketing_id + produk_id)
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ pesan: "Produk ini sudah ada di form" });
    }
    res.status(400).json({ pesan: err.message });
  }
};

// PUT /api/estimasi/produk/:barisId/marketing  -> marketing ubah angka (saat draft)
exports.updateMarketing = async (req, res) => {
  try {
    const baris = await EstimasiOrder.getById(req.params.barisId);
    if (!baris) return res.status(404).json({ pesan: "Baris tidak ditemukan" });
    await cekMasihDraft(baris.estimasi_marketing_id);
    await EstimasiOrder.updateMarketing(req.params.barisId, req.body);
    res.json({ pesan: "Angka marketing diperbarui" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// PUT /api/estimasi/produk/:barisId/ppic  -> PPIC terima/tolak + sesuaikan angka
exports.updatePpic = async (req, res) => {
  try {
    // 1. Cari barisnya
    const baris = await EstimasiOrder.getById(req.params.barisId);
    if (!baris) return res.status(404).json({ pesan: "Baris tidak ditemukan" });

    // 2. PPIC hanya boleh memproses estimasi yang sudah dikirim
    const estimasi = await EstimasiMarketing.getById(
      baris.estimasi_marketing_id,
    );
    if (estimasi.status !== "dikirim") {
      return res.status(400).json({
        pesan: "Estimasi belum dikirim marketing, PPIC belum bisa memproses",
      });
    }

    // 3. Cek status_ppic (kalau tidak dikirim, pakai status lama)
    const status_ppic = req.body.status_ppic || baris.status_ppic;
    if (!["menunggu", "diterima", "ditolak"].includes(status_ppic)) {
      return res
        .status(400)
        .json({ pesan: "status_ppic harus 'diterima' atau 'ditolak'" });
    }

    // 4. Kalau tidak dikirim di body, pakai angka lama
    let rakit_minggu_depan =
      req.body.rakit_minggu_depan ?? baris.rakit_minggu_depan;
    let rakit_sisa_minggu_ini =
      req.body.rakit_sisa_minggu_ini ?? baris.rakit_sisa_minggu_ini;
    const keterangan = (req.body.keterangan ?? baris.keterangan ?? "").trim();

    // 5. Kalau ditolak: keterangan wajib, angka jadi 0
    if (status_ppic === "ditolak") {
      if (!keterangan) {
        return res
          .status(400)
          .json({ pesan: "Keterangan wajib diisi kalau ditolak" });
      }
      rakit_minggu_depan = 0;
      rakit_sisa_minggu_ini = 0;
    }

    // 6. Simpan
    await EstimasiOrder.updatePpic(req.params.barisId, {
      rakit_minggu_depan,
      rakit_sisa_minggu_ini,
      keterangan,
      status_ppic,
    });

    res.json({
      pesan: `Baris ${status_ppic}`,
      status_ppic,
      rakit_minggu_depan,
      rakit_sisa_minggu_ini,
    });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// DELETE /api/estimasi/produk/:barisId  -> marketing hapus produk (saat draft)
exports.hapusProduk = async (req, res) => {
  try {
    const baris = await EstimasiOrder.getById(req.params.barisId);
    if (!baris) return res.status(404).json({ pesan: "Baris tidak ditemukan" });
    await cekMasihDraft(baris.estimasi_marketing_id);
    await EstimasiOrder.remove(req.params.barisId);
    res.json({ pesan: "Produk dihapus dari estimasi" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// DELETE /api/estimasi/:id  -> hapus estimasi (hanya saat draft)
exports.hapus = async (req, res) => {
  try {
    await cekMasihDraft(req.params.id);
    await EstimasiMarketing.remove(req.params.id);
    res.json({ pesan: "Estimasi dihapus" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// POST /api/estimasi/:id/revisi  -> marketing buat revisi dari form yang sudah dikirim
exports.buatRevisi = async (req, res) => {
  try {
    const asal = await EstimasiMarketing.getById(req.params.id);
    if (!asal)
      return res.status(404).json({ pesan: "Estimasi tidak ditemukan" });
    if (asal.status !== "dikirim") {
      return res
        .status(400)
        .json({ pesan: "Hanya form yang sudah dikirim yang bisa direvisi" });
    }
    const alasan = (req.body.alasan_revisi || "").trim();
    if (!alasan)
      return res.status(400).json({ pesan: "Alasan revisi wajib diisi" });

    // Jangan sampai ada 2 draft revisi dari form yang sama
    const draft = await EstimasiMarketing.cariDraftRevisi(asal.id);
    if (draft) {
      return res.status(409).json({
        pesan: `Sudah ada draft revisi (${draft.no_order}). Lanjutkan draft itu.`,
        estimasi_id: draft.id,
      });
    }

    const baru = await EstimasiMarketing.buatRevisi(asal, alasan);
    baru.peringatan = (await EstimasiMarketing.sudahDiprosesPpic(asal.id))
      ? "PPIC sudah memproses form ini. Revisi akan berdampak ke rencana perakitan."
      : null;
    res.status(201).json(baru);
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};

// PUT /api/estimasi/:id/terima  -> PPIC menandai form sudah diterima/dilihat
exports.terima = async (req, res) => {
  try {
    const estimasi = await EstimasiMarketing.getById(req.params.id);
    if (!estimasi)
      return res.status(404).json({ pesan: "Estimasi tidak ditemukan" });
    if (estimasi.status !== "dikirim") {
      return res
        .status(400)
        .json({ pesan: "Hanya form yang sedang berlaku yang bisa diterima" });
    }
    await EstimasiMarketing.terima(req.params.id);
    res.json({ pesan: "Form diterima PPIC" });
  } catch (err) {
    res.status(400).json({ pesan: err.message });
  }
};
