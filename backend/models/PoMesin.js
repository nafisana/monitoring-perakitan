const { pool } = require("../config/db");
const { ErrorPengguna } = require("../utils/balasError");
const { hitungMoq } = require("../utils/moq");

const NOMOR_PER_TAHUN = 1000000; // 26000001 = tahun 26, urutan 1

// Tanggal hari ini di Indonesia (WIB): "2026-12-27"
function hariIni() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// Ambil nomor order berurutan sebanyak jumlah, dikembalikan nomor pertamanya.
// Baris tahun terkunci sampai transaksi selesai, jadi nomor tidak mungkin kembar
async function ambilNomor(conn, jumlah) {
  const tahun = Number(hariIni().slice(2, 4)); // "2026-12-27" -> 26
  await conn.query(
    `INSERT INTO nomor_po_mesin (tahun, terakhir) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE terakhir = terakhir + VALUES(terakhir)`,
    [tahun, jumlah],
  );
  const [[{ terakhir }]] = await conn.query(
    "SELECT terakhir FROM nomor_po_mesin WHERE tahun = ?",
    [tahun],
  );
  if (terakhir >= NOMOR_PER_TAHUN)
    throw new ErrorPengguna("Nomor order tahun ini sudah habis");
  return tahun * NOMOR_PER_TAHUN + terakhir - jumlah + 1;
}

// Kebutuhan material (kg) = quantity × berat shoot / CV / 1000
// (null kalau berat shoot atau CV belum diisi)
function hitungMaterial(qty, berat_shoot, cv) {
  if (!(Number(berat_shoot) > 0) || !(Number(cv) > 0)) return null;
  return Number(((qty * berat_shoot) / cv / 1000).toFixed(2));
}

// Kebutuhan shift = quantity / MOQ, dibulatkan ke atas (MOQ = hasil satu shift)
// (null kalau CT atau CV belum diisi)
function hitungShift(qty, ct, cv) {
  const moq = hitungMoq(ct, cv);
  return moq ? Math.ceil(qty / moq) : null;
}

// Data casing untuk PO: dari tabel casing, kecuali PO yang sudah dikunci
const SQL_DATA_CASING = [
  "jenis_resin",
  "tonage",
  "ct",
  "cv",
  "berat_shoot",
  "berat_pcs",
]
  .map((k) => `IF(pm.terkunci = 1, pm.${k}, c.${k}) AS ${k}`)
  .join(", ");

const PoMesin = {
  // Pilihan periode: estimasi dikirim milik brand + revisi PO terakhirnya
  async ambilPeriode(brand_id) {
    const [rows] = await pool.query(
      `SELECT em.id, em.no_order, em.periode, em.periode_selesai,
              COALESCE(MAX(pm.revisi), 0) AS revisi_po
       FROM estimasi_marketing em
       LEFT JOIN po_mesin pm
         ON pm.brand_id = em.brand_id AND pm.periode = em.periode
        AND pm.periode_selesai = em.periode_selesai
       WHERE em.brand_id = ? AND em.status = 'dikirim'
       GROUP BY em.id, em.no_order, em.periode, em.periode_selesai
       ORDER BY em.periode DESC, em.id DESC`,
      [brand_id],
    );
    return rows;
  },

  // Isi PO satu periode. PO yang masih berjalan mengikuti data Casing terbaru,
  // PO yang periodenya sudah lewat tetap memakai data lama (lihat kunciPoLewat)
  async ambilPerEstimasi(estimasi_marketing_id) {
    const [rows] = await pool.query(
      `SELECT pm.no_order, i.kode_item, i.nama_item,
              pm.qty, pm.qty_semula, pm.revisi,
              ${SQL_DATA_CASING}
       FROM estimasi_marketing em
       JOIN po_mesin pm
         ON pm.brand_id = em.brand_id AND pm.periode = em.periode
        AND pm.periode_selesai = em.periode_selesai
       JOIN item i   ON i.id = pm.item_id
       JOIN casing c ON c.id = i.casing_id
       WHERE em.id = ?
       ORDER BY i.nama_item, pm.no_order`,
      [estimasi_marketing_id],
    );
    return rows.map((r) => ({
      ...r,
      kebutuhan_material: hitungMaterial(r.qty, r.berat_shoot, r.cv),
      kebutuhan_shift: hitungShift(r.qty, r.ct, r.cv),
    }));
  },

  // Dipanggil sebelum casing diubah: PO casing ini yang periodenya sudah lewat
  // menyimpan data casing saat ini, jadi tidak ikut berubah
  async kunciPoLewat(casing_id) {
    await pool.query(
      `UPDATE po_mesin pm
         JOIN item i   ON i.id = pm.item_id
         JOIN casing c ON c.id = i.casing_id
          SET pm.jenis_resin = c.jenis_resin, pm.tonage = c.tonage,
              pm.ct = c.ct, pm.cv = c.cv,
              pm.berat_shoot = c.berat_shoot, pm.berat_pcs = c.berat_pcs,
              pm.terkunci = 1
        WHERE c.id = ? AND pm.terkunci = 0 AND pm.periode_selesai < ?`,
      [casing_id, hariIni()],
    );
  },

  // Kirim rencana inject yang tersimpan ke mesin.
  //   item yang belum punya PO     -> PO baru dengan nomor order baru
  //   quantity beda dari PO-nya    -> revisi, nomor order tetap
  //   rencana dikosongkan          -> revisi dengan quantity 0 (dibatalkan)
  async kirim(estimasi_marketing_id, item_ids, oleh) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Estimasi dikunci supaya dua orang tidak mengirim bersamaan
      const [est] = await conn.query(
        `SELECT brand_id, periode, periode_selesai, status
         FROM estimasi_marketing WHERE id = ? FOR UPDATE`,
        [estimasi_marketing_id],
      );
      if (est.length === 0) throw new ErrorPengguna("Estimasi tidak ditemukan");
      const { brand_id, periode, periode_selesai, status } = est[0];
      if (status !== "dikirim")
        throw new ErrorPengguna(
          "Estimasi ini sudah direvisi. Muat ulang halaman, lalu pilih estimasi terbaru.",
        );

      // 1. Rencana inject + CT dan CV untuk cek MOQ, dan PO yang sudah ada di periode ini
      const [rencana] = await conn.query(
        `SELECT ri.item_id, ri.qty, i.kode_item, c.ct, c.cv
         FROM rencana_inject ri
         JOIN item i   ON i.id = ri.item_id
         JOIN casing c ON c.id = i.casing_id
         WHERE ri.estimasi_marketing_id = ? AND ri.item_id IN (?)
         ORDER BY i.nama_item`,
        [estimasi_marketing_id, item_ids],
      );
      const [poLama] = await conn.query(
        `SELECT item_id, no_order, qty, revisi FROM po_mesin
         WHERE brand_id = ? AND periode = ? AND periode_selesai = ?
         FOR UPDATE`,
        [brand_id, periode, periode_selesai],
      );
      const petaPo = new Map(poLama.map((p) => [p.item_id, p]));

      // 2. Pisahkan PO baru dan revisi
      const baru = rencana.filter((r) => r.qty > 0 && !petaPo.has(r.item_id));
      const revisi = rencana.filter(
        (r) => petaPo.has(r.item_id) && petaPo.get(r.item_id).qty !== r.qty,
      );
      if (baru.length + revisi.length === 0)
        throw new ErrorPengguna(
          "Semua rencana inject sudah dikirim. Muat ulang halaman ini.",
        );
      for (const r of [...baru, ...revisi]) {
        const moq = hitungMoq(r.ct, r.cv);
        if (r.qty > 0 && moq && r.qty < moq)
          throw new ErrorPengguna(
            `Rencana inject ${r.kode_item} di bawah MOQ. Minimal ${moq} pcs.`,
          );
      }

      // 3. Nomor order baru dan angka revisi berikutnya
      const nomorPertama = baru.length
        ? await ambilNomor(conn, baru.length)
        : null;
      const revisiBerikutnya = Math.max(0, ...poLama.map((p) => p.revisi)) + 1;
      const susunBaris = (r, no_order, qty_semula, revisi_ke) => [
        no_order,
        brand_id,
        periode,
        periode_selesai,
        r.item_id,
        r.qty,
        qty_semula,
        revisi_ke,
        oleh,
      ];

      // 4. Simpan sekaligus
      await conn.query(
        `INSERT INTO po_mesin
           (no_order, brand_id, periode, periode_selesai, item_id, qty,
            qty_semula, revisi, dikirim_oleh)
         VALUES ?
         ON DUPLICATE KEY UPDATE
           qty          = VALUES(qty),
           qty_semula   = VALUES(qty_semula),
           revisi       = VALUES(revisi),
           dikirim_oleh = VALUES(dikirim_oleh)`,
        [
          [
            ...baru.map((r, i) => susunBaris(r, nomorPertama + i, null, 0)),
            ...revisi.map((r) => {
              const po = petaPo.get(r.item_id);
              return susunBaris(r, po.no_order, po.qty, revisiBerikutnya);
            }),
          ],
        ],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};

module.exports = PoMesin;
