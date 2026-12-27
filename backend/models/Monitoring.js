const { pool } = require("../config/db");
const Stok = require("./Stok");
const { ErrorPengguna } = require("../utils/balasError");
const { hitungMoq } = require("../utils/moq");

const BELUM_PERNAH_SO = "1900-01-01"; // pengganti tanggal SO untuk brand yang belum pernah SO

// Simpan qty banyak item sekaligus. qty 0 = hapus, kecuali simpanNol
// kunci: kolom selain item_id yang menentukan baris, contoh { brand_id, tanggal_so }
async function simpanQty(conn, tabel, kunci, baris, oleh, simpanNol = false) {
  const kolom = Object.keys(kunci);
  const dihapus = (b) => b.qty === 0 && !simpanNol;
  const hapus = baris.filter(dihapus).map((b) => b.item_id);
  const isi = baris.filter((b) => !dihapus(b));
  if (hapus.length > 0) {
    await conn.query(
      `DELETE FROM ${tabel}
       WHERE ${kolom.map((k) => `${k} = ?`).join(" AND ")} AND item_id IN (?)`,
      [...Object.values(kunci), hapus],
    );
  }
  if (isi.length > 0) {
    await conn.query(
      `INSERT INTO ${tabel} (${kolom.join(", ")}, item_id, qty, diubah_oleh)
       VALUES ?
       ON DUPLICATE KEY UPDATE
         qty         = VALUES(qty),
         diubah_oleh = VALUES(diubah_oleh)`,
      [isi.map((b) => [...Object.values(kunci), b.item_id, b.qty, oleh])],
    );
  }
}

const Monitoring = {
  // Kekurangan casing untuk satu estimasi:
  //   stok saat ini = SO terakhir + PO minggu ini
  //   kebutuhan EO  = rakit minggu depan + sisa rakit minggu ini
  //   stok akhir    = stok saat ini − kebutuhan EO
  // Stok saat ini dan stok akhir dihitung di tampilan, karena PO bisa diketik di sana
  async ambilPerEstimasi(estimasi_marketing_id) {
    // 1. Ambil brand dari estimasi
    const [est] = await pool.query(
      "SELECT brand_id, periode, periode_selesai FROM estimasi_marketing WHERE id = ?",
      [estimasi_marketing_id],
    );
    if (est.length === 0) throw new ErrorPengguna("Estimasi tidak ditemukan");
    const { brand_id, periode, periode_selesai } = est[0];

    // 2. Hasil SO terakhir per item
    const tanggal_so = await Stok.ambilTanggalSOTerakhir(brand_id);
    const stok = await Stok.ambilSaatIni(brand_id);

    // 3. Kebutuhan dari estimasi (baris ditolak tidak dihitung)
    const [keb] = await pool.query(
      `SELECT kp.item_id,
              SUM(kp.qty_per_karton *
                  (eo.rakit_minggu_depan + eo.rakit_sisa_minggu_ini)) AS keb_eo
       FROM estimasi_order eo
       JOIN komposisi_produk kp ON kp.produk_id = eo.produk_id
       WHERE eo.estimasi_marketing_id = ? AND eo.status_ppic <> 'ditolak'
       GROUP BY kp.item_id`,
      [estimasi_marketing_id],
    );
    const petaKeb = new Map(keb.map((k) => [k.item_id, Number(k.keb_eo)]));

    // 4. CT dan CV casing, PO minggu ini, rencana inject, PO yang sudah dikirim ke mesin
    const [isian] = await pool.query(
      `SELECT i.id AS item_id, c.ct, c.cv,
              po.qty AS po_pcs, ri.qty AS rencana_pcs,
              pm.qty AS terkirim_pcs
       FROM item i
       JOIN casing c ON c.id = i.casing_id
       LEFT JOIN po_minggu_ini po
         ON po.item_id = i.id AND po.brand_id = ? AND po.tanggal_so = ?
       LEFT JOIN rencana_inject ri
         ON ri.item_id = i.id AND ri.estimasi_marketing_id = ?
       LEFT JOIN po_mesin pm
         ON pm.item_id = i.id AND pm.brand_id = ?
        AND pm.periode = ? AND pm.periode_selesai = ?`,
      [
        brand_id,
        tanggal_so || BELUM_PERNAH_SO,
        estimasi_marketing_id,
        brand_id,
        periode,
        periode_selesai,
      ],
    );
    const petaIsian = new Map(isian.map((r) => [r.item_id, r]));

    // 5. Gabungkan
    const items = stok.map((s) => {
      const r = petaIsian.get(s.item_id);
      return {
        item_id: s.item_id,
        kode_item: s.kode_item,
        nama_item: s.nama_item,
        so_pcs: s.so_pcs,
        po_pcs: r.po_pcs,
        keb_eo: petaKeb.get(s.item_id) || 0,
        moq: hitungMoq(r.ct, r.cv),
        // Estimasi hasil revisi belum punya rencana: pakai quantity yang sudah dikirim
        rencana_pcs: r.rencana_pcs ?? r.terkirim_pcs,
        terkirim_pcs: r.terkirim_pcs,
      };
    });
    return { tanggal_so, items };
  },

  // Simpan PO minggu ini dan rencana inject yang diubah saja
  // po, rencana: [{ item_id, qty }], qty 0 = kosongkan
  async simpan(estimasi_marketing_id, { tanggal_so, po, rencana }, oleh) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [est] = await conn.query(
        "SELECT brand_id, status FROM estimasi_marketing WHERE id = ?",
        [estimasi_marketing_id],
      );
      if (est.length === 0) throw new ErrorPengguna("Estimasi tidak ditemukan");
      const { brand_id, status } = est[0];
      if (status !== "dikirim")
        throw new ErrorPengguna(
          "Estimasi ini sudah direvisi. Muat ulang halaman, lalu pilih estimasi terbaru.",
        );

      // Ada SO baru sejak halaman dibuka: PO yang diketik sudah ikut terhitung di SO itu
      const terakhir = await Stok.ambilTanggalSOTerakhir(brand_id, conn);
      if (po.length > 0 && terakhir !== tanggal_so)
        throw new ErrorPengguna(
          "Ada SO baru, jadi PO minggu ini dikosongkan. Muat ulang halaman ini.",
        );

      // Rencana inject tidak boleh di bawah MOQ
      if (rencana.length > 0) {
        const [rows] = await conn.query(
          `SELECT i.id, i.kode_item, c.ct, c.cv
           FROM item i JOIN casing c ON c.id = i.casing_id
           WHERE i.id IN (?)`,
          [rencana.map((b) => b.item_id)],
        );
        const peta = new Map(rows.map((r) => [r.id, r]));
        for (const b of rencana) {
          const it = peta.get(b.item_id);
          if (!it) throw new ErrorPengguna(`Item ${b.item_id} tidak ditemukan`);
          const moq = hitungMoq(it.ct, it.cv);
          if (b.qty > 0 && moq && b.qty < moq)
            throw new ErrorPengguna(
              `Rencana inject ${it.kode_item} di bawah MOQ. Minimal ${moq} pcs.`,
            );
        }
      }

      await simpanQty(
        conn,
        "po_minggu_ini",
        { brand_id, tanggal_so: terakhir || BELUM_PERNAH_SO },
        po,
        oleh,
      );
      await simpanQty(
        conn,
        "rencana_inject",
        { estimasi_marketing_id },
        rencana,
        oleh,
        true, // 0 disimpan, supaya PO yang sudah dikirim bisa dibatalkan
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

module.exports = Monitoring;
