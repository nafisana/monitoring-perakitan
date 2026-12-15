// Tab Estimasi Order: PPIC memeriksa estimasi brand ini yang sudah dikirim
// (BRAND_ID ada di perakitan-brand.js)
const URL_ESTIMASI = "/api/form-estimasi"; // samakan dengan alamat API di server.js

let eoSemua = [];
let eoAktif = null; // estimasi yang sedang dibuka (lengkap dengan produk)
let eoProdukBrand = []; // semua produk brand ini (supaya PPIC bisa menambah rakit)
let eoFokusBerikut = null; // setelah Enter: kotak di baris berikutnya yang difokus { baris, kolom }

const eoDaftar = document.getElementById("eo-daftar");
const eoDetail = document.getElementById("eo-detail");

// ========== FUNGSI BANTU: TANGGAL ==========
// Waktu dari database (UTC) -> jam WIB, contoh: "12 Des 2026 08.28"
function formatWaktu(teks) {
  if (!teks) return "-";
  const t = new Date(String(teks).replace(" ", "T").slice(0, 19) + "Z");
  return t.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

// Periode dari–sampai: "14–19 Des 2026" atau "28 Des 2026 – 2 Jan 2027"
function eoFormatPeriode(e) {
  const dari = new Date(String(e.periode).slice(0, 10) + "T00:00:00");
  const sampai = e.periode_selesai
    ? new Date(String(e.periode_selesai).slice(0, 10) + "T00:00:00")
    : new Date(dari.getFullYear(), dari.getMonth(), dari.getDate() + 5);
  const opsi = { day: "numeric", month: "short", year: "numeric" };
  const teksSampai = sampai.toLocaleDateString("id-ID", opsi);
  if (
    dari.getMonth() === sampai.getMonth() &&
    dari.getFullYear() === sampai.getFullYear()
  ) {
    return `${dari.getDate()}–${teksSampai}`;
  }
  return `${dari.toLocaleDateString("id-ID", opsi)} – ${teksSampai}`;
}

// ========== FUNGSI BANTU: TAMPILAN ==========
// Kotak info kecil (label + nilai)
function buatSpek(label, nilai) {
  const kotak = document.createElement("div");
  kotak.className = "spek-kotak";
  const l = document.createElement("span");
  l.className = "spek-label";
  l.textContent = label;
  const n = document.createElement("span");
  n.className = "spek-nilai";
  n.textContent = nilai ?? "-";
  kotak.append(l, n);
  return kotak;
}

// Kotak isian angka rakit
function buatInputAngka(nilai) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.className = "input-angka";
  input.value = nilai ?? "";
  return input;
}

// Tekan Enter di kotak isian = simpan baris itu, lalu kursor pindah ke baris berikutnya
// (kolom yang sama), seperti di Excel
function pasangEnter(inputs, urutanBaris, simpan) {
  inputs.forEach((input) => {
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      eoFokusBerikut = { baris: urutanBaris + 1, kolom: input.dataset.kolom };
      simpan();
    });
  });
}

// Fokus ke kotak yang diingat setelah tabel digambar ulang
function fokusKotakBerikut() {
  if (!eoFokusBerikut) return;
  const { baris, kolom } = eoFokusBerikut;
  eoFokusBerikut = null;
  const tr = document.getElementById("eo-tabel").rows[baris];
  const kotak = tr && tr.querySelector(`[data-kolom="${kolom}"]`);
  if (kotak && !kotak.disabled) {
    kotak.focus();
    if (kotak.select) kotak.select();
  }
}

// Elemen teks kecil dengan class tertentu (lencana, keterangan, dll.)
function buatLencana(teks, kelas) {
  const span = document.createElement("span");
  span.className = kelas;
  span.textContent = teks;
  return span;
}

// Nomor order + "· Revisi ke-1" (teks, bukan lencana)
function isiNoOrder(el, e) {
  el.textContent = e.no_order;
  if (e.revisi_ke > 0)
    el.appendChild(buatLencana(` · Revisi ke-${e.revisi_ke}`, "teks-revisi"));
}

// ========== 1. AMBIL DATA ==========
async function muatEstimasi() {
  try {
    const semua = await API.get(URL_ESTIMASI);
    // Hanya estimasi brand ini yang sedang berlaku (dikirim), terbaru di atas.
    // Form yang sudah digantikan revisi tidak ditampilkan.
    eoSemua = semua
      .filter((e) => e.status === "dikirim" && e.brand_id === BRAND_ID)
      .sort(
        (a, b) =>
          String(b.periode).localeCompare(String(a.periode)) || b.id - a.id,
      );
    tampilkanDaftarEstimasi();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 2. TAMPILAN DAFTAR ==========
function tampilkanDaftarEstimasi() {
  const perluDicek = eoSemua.filter((e) => !e.diterima_pada).length;
  document.getElementById("eo-jumlah").textContent =
    `${eoSemua.length} estimasi` +
    (perluDicek ? ` · ${perluDicek} perlu dicek` : "");
  const wadah = document.getElementById("eo-daftar-estimasi");
  wadah.innerHTML = "";

  if (eoSemua.length === 0) {
    wadah.innerHTML =
      '<p class="kosong">Belum ada estimasi yang dikirim marketing</p>';
    return;
  }

  eoSemua.forEach((e) => {
    const kartu = document.createElement("div");
    kartu.className = "kartu-data kartu-estimasi";
    if (!e.diterima_pada) kartu.classList.add("perlu-dicek");
    kartu.addEventListener("click", () => bukaEstimasi(e.id));

    const kepala = document.createElement("div");
    kepala.className = "kepala-kartu";
    const judul = document.createElement("div");
    const sub = document.createElement("div");
    sub.className = "subjudul-kartu";
    isiNoOrder(sub, e);
    const nama = document.createElement("div");
    nama.className = "judul-kartu";
    nama.textContent = `Periode ${eoFormatPeriode(e)}`;
    judul.append(sub, nama);
    if (e.revisi_ke > 0 && e.alasan_revisi) {
      const alasan = document.createElement("div");
      alasan.className = "alasan-kartu";
      alasan.textContent = `Alasan revisi: ${e.alasan_revisi}`;
      judul.appendChild(alasan);
    }

    // Kanan kartu: SATU lencana, Perlu dicek atau Diterima
    const kanan = document.createElement("div");
    kanan.className = "aksi-kartu";
    kanan.appendChild(
      e.diterima_pada
        ? buatLencana("Diterima", "lencana-diterima")
        : buatLencana("Perlu dicek", "lencana-perlu-dicek"),
    );

    kepala.append(judul, kanan);
    kartu.appendChild(kepala);
    wadah.appendChild(kartu);
  });
}

// ========== 3. TAMPILAN DETAIL ==========
async function bukaEstimasi(id) {
  try {
    const [estimasi, produk] = await Promise.all([
      API.get(`${URL_ESTIMASI}/${id}`),
      API.get("/api/produk"),
    ]);
    eoAktif = estimasi;
    // Semua produk brand ini, urut kode produk (JSP T-2 sebelum JSP T-10)
    eoProdukBrand = produk
      .filter((p) => p.brand_id === BRAND_ID)
      .sort((a, b) =>
        String(a.kode_produk || "").localeCompare(
          String(b.kode_produk || ""),
          "id",
          { numeric: true },
        ),
      );
    eoDaftar.hidden = true;
    eoDetail.hidden = false;
    tampilkanDetailEstimasi();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

function kembaliKeDaftarEstimasi() {
  eoAktif = null;
  eoDetail.hidden = true;
  eoDaftar.hidden = false;
  muatEstimasi();
}

// Tombol Terima form (atau lencana Diterima), di kanan bersebelahan dengan progres
function tampilkanAksiKepala() {
  const e = eoAktif;
  const progres = document.getElementById("eo-progres");

  // Pembungkus dibuat sekali, lalu label progres dimasukkan ke dalamnya
  let wadah = document.getElementById("eo-aksi-tambahan");
  if (!wadah) {
    wadah = document.createElement("span");
    wadah.id = "eo-aksi-tambahan";
    wadah.className = "eo-aksi-tambahan";
    progres.before(wadah);
    wadah.appendChild(progres);
  }

  // Hapus lencana/tombol lama (label progres tetap), lalu pasang yang baru di kirinya
  [...wadah.children].forEach((el) => {
    if (el !== progres) el.remove();
  });
  progres.before(
    e.diterima_pada
      ? buatLencana("Diterima", "lencana-diterima")
      : buatTombol("Terima form", terimaForm),
  );

  // Kotak alasan revisi di atas info
  let catatan = document.getElementById("eo-catatan");
  if (!catatan) {
    catatan = document.createElement("div");
    catatan.id = "eo-catatan";
    catatan.className = "catatan-revisi";
    document.getElementById("eo-info").before(catatan);
  }
  catatan.hidden = !(e.revisi_ke > 0);
  catatan.textContent = `Alasan revisi: ${e.alasan_revisi || "-"}`;
}

function tampilkanDetailEstimasi() {
  const e = eoAktif;
  isiNoOrder(document.getElementById("eo-no-order"), e);
  document.getElementById("eo-judul").textContent =
    `Periode ${eoFormatPeriode(e)}`;

  // Progres: berapa baris yang sudah diterima / ditolak
  const sudah = e.produk.filter((p) => p.status_ppic !== "menunggu").length;
  const progres = document.getElementById("eo-progres");
  progres.textContent = `${sudah} / ${e.produk.length} diperiksa`;
  progres.classList.toggle("selesai", sudah === e.produk.length);

  tampilkanAksiKepala();

  const info = document.getElementById("eo-info");
  info.innerHTML = "";
  info.append(
    buatSpek("Periode", eoFormatPeriode(e)),
    buatSpek("Dikirim pada", formatWaktu(e.dikirim_pada)),
  );

  tampilkanTabelEstimasi();
}

function tampilkanTabelEstimasi() {
  const tbody = document.getElementById("eo-tabel");
  tbody.innerHTML = "";
  const adaRevisi = eoAktif.revisi_ke > 0;

  // Qty versi sebelumnya per produk (untuk highlight perubahan)
  const qtySebelumnya = {};
  (eoAktif.produk_sebelumnya || []).forEach(
    (p) => (qtySebelumnya[p.produk_id] = p.qty_marketing),
  );

  if (eoProdukBrand.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 8;
    td.className = "kosong";
    td.textContent = "Brand ini belum punya produk.";
    return;
  }

  // Semua produk brand tampil. Yang tidak diisi marketing: estimasi "-",
  // PPIC tinggal isi angka rakit lalu klik ✓.
  eoProdukBrand.forEach((produk, urutan) => {
    const p = eoAktif.produk.find((baris) => baris.produk_id === produk.id); // undefined = belum ada di form
    const tr = tbody.insertRow();
    // Revisi: estimasi produk ini di versi sebelumnya (kalau ada)
    const qtyLama = adaRevisi ? qtySebelumnya[produk.id] : undefined;
    const dihapusDiRevisi = qtyLama !== undefined && Number(qtyLama) > 0;

    const tdKode = buatSel(produk.kode_produk || "-");
    tdKode.className = "kode-item";
    const tdNama = buatSel(produk.nama_produk);

    // Kotak isian angka rakit dan keterangan
    const inputDepan = buatInputAngka(p ? p.rakit_minggu_depan : "");
    const inputSisa = buatInputAngka(p ? p.rakit_sisa_minggu_ini : "");
    const inputKet = document.createElement("input");
    inputKet.type = "text";
    inputKet.className = "input-keterangan";
    inputKet.placeholder = "Keterangan...";
    inputKet.value = p ? p.keterangan || "" : "";
    inputDepan.dataset.kolom = "depan";
    inputSisa.dataset.kolom = "sisa";
    inputKet.dataset.kolom = "ket";

    const tdDepan = document.createElement("td");
    tdDepan.appendChild(inputDepan);
    const tdSisa = document.createElement("td");
    tdSisa.appendChild(inputSisa);
    const tdKet = document.createElement("td");
    tdKet.appendChild(inputKet);
    const tdAksi = document.createElement("td");
    const aksi = document.createElement("div");
    aksi.className = "aksi-ppic";
    tdAksi.appendChild(aksi);

    // ----- Produk yang tidak ada di form marketing -----
    if (!p) {
      const simpan = () =>
        tambahRakitPpic(produk, inputDepan, inputSisa, inputKet);
      aksi.append(buatTombol("✓", simpan, "terima kecil"));
      pasangEnter([inputDepan, inputSisa, inputKet], urutan, simpan);

      // Dihapus marketing di revisi ini: "-" lalu "Sebelumnya: 78" kecil di bawahnya
      const tdQty = document.createElement("td");
      tdQty.append("-");
      if (dihapusDiRevisi) {
        tdQty.appendChild(
          buatLencana(`Sebelumnya: ${qtyLama}`, "qty-sebelumnya"),
        );
        tdNama.appendChild(
          buatLencana("Dihapus pada revisi ini", "tanda-perubahan dihapus"),
        );
      }
      tr.append(
        tdKode,
        tdNama,
        tdQty,
        tdDepan,
        tdSisa,
        tdKet,
        buatSel("-"),
        tdAksi,
      );
      return;
    }

    // ----- Produk yang ada di form -----
    const ditolak = p.status_ppic === "ditolak";
    const dariMarketing = Number(p.qty_marketing) > 0; // 0 = baris tambahan PPIC
    const produkBaru = adaRevisi && dariMarketing && qtyLama === undefined;
    const qtyBerubah =
      dariMarketing &&
      qtyLama !== undefined &&
      Number(qtyLama) !== Number(p.qty_marketing);

    // Warna baris: perubahan revisi lebih penting dari beda angka PPIC
    if (produkBaru) tr.classList.add("baris-baru");
    else if (qtyBerubah) tr.classList.add("baris-berubah");
    else if (Number(p.rakit_minggu_depan) !== Number(p.qty_marketing))
      tr.classList.add("beda");

    if (produkBaru)
      tdNama.appendChild(
        buatLencana("Produk baru pada revisi ini", "tanda-perubahan baru"),
      );
    if (!dariMarketing && dihapusDiRevisi) {
      tdNama.appendChild(
        buatLencana("Dihapus pada revisi ini", "tanda-perubahan dihapus"),
      );
    }

    // Estimasi sekarang (baris tambahan PPIC: "-").
    // Revisi: angka versi sebelumnya ditulis kecil di bawahnya, "Sebelumnya: 30"
    const tdQty = document.createElement("td");
    tdQty.append(dariMarketing ? String(p.qty_marketing) : "-");
    if (qtyBerubah || (!dariMarketing && dihapusDiRevisi)) {
      tdQty.appendChild(
        buatLencana(`Sebelumnya: ${qtyLama}`, "qty-sebelumnya"),
      );
    }

    // Saat ditolak, angka dikunci di 0
    inputDepan.disabled = ditolak;
    inputSisa.disabled = ditolak;

    const tdStatus = buatSel(p.status_ppic);
    tdStatus.className = `ppic-${p.status_ppic}`;

    // Tombol ✓ terima dan ✗ tolak
    aksi.append(
      buatTombol(
        "✓",
        () => simpanBaris(p, "diterima", inputDepan, inputSisa, inputKet),
        "terima kecil",
      ),
      buatTombol(
        "✗",
        () => simpanBaris(p, "ditolak", inputDepan, inputSisa, inputKet),
        "tolak kecil",
      ),
    );
    // Enter = simpan dengan status sekarang (baris ditolak tetap ditolak, lainnya diterima)
    pasangEnter([inputDepan, inputSisa, inputKet], urutan, () =>
      simpanBaris(
        p,
        ditolak ? "ditolak" : "diterima",
        inputDepan,
        inputSisa,
        inputKet,
      ),
    );

    tr.append(tdKode, tdNama, tdQty, tdDepan, tdSisa, tdKet, tdStatus, tdAksi);
  });

  // Setelah Enter: kursor ke baris berikutnya
  fokusKotakBerikut();
}

// ========== 4. TERIMA FORM ==========
async function terimaForm() {
  try {
    await API.put(`${URL_ESTIMASI}/${eoAktif.id}/terima`);
    tampilkanPesan(
      "pesan",
      "Form diterima. Marketing akan melihat tanda Diterima PPIC.",
    );
    await bukaEstimasi(eoAktif.id);
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 5. TERIMA / TOLAK SATU BARIS ==========
async function simpanBaris(p, status, inputDepan, inputSisa, inputKet) {
  const keterangan = inputKet.value.trim();

  if (status === "ditolak" && !keterangan) {
    eoFokusBerikut = null;
    tampilkanPesan(
      "pesan",
      "Isi alasan penolakan pada kolom keterangan.",
      "error",
    );
    inputKet.focus();
    return;
  }

  try {
    await API.put(`${URL_ESTIMASI}/produk/${p.id}/ppic`, {
      status_ppic: status,
      rakit_minggu_depan: Number(inputDepan.value) || 0,
      rakit_sisa_minggu_ini: Number(inputSisa.value) || 0,
      keterangan,
    });
    // PPIC sudah mulai memproses, berarti form otomatis dianggap diterima
    if (!eoAktif.diterima_pada)
      await API.put(`${URL_ESTIMASI}/${eoAktif.id}/terima`);
    await bukaEstimasi(eoAktif.id); // muat ulang supaya angka & progres terbaru
  } catch (err) {
    eoFokusBerikut = null;
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 6. PPIC MENAMBAH RAKIT PRODUK YANG TIDAK ADA DI FORM ==========
async function tambahRakitPpic(produk, inputDepan, inputSisa, inputKet) {
  const rakitDepan = Number(inputDepan.value) || 0;
  const rakitSisa = Number(inputSisa.value) || 0;
  if (rakitDepan === 0 && rakitSisa === 0) {
    eoFokusBerikut = null;
    tampilkanPesan(
      "pesan",
      `Isi angka rakit untuk ${produk.nama_produk} dulu.`,
      "error",
    );
    inputDepan.focus();
    return;
  }

  try {
    await API.post(`${URL_ESTIMASI}/${eoAktif.id}/ppic`, {
      produk_id: produk.id,
      rakit_minggu_depan: rakitDepan,
      rakit_sisa_minggu_ini: rakitSisa,
      keterangan: inputKet.value.trim(),
    });
    // PPIC sudah mulai memproses, berarti form otomatis dianggap diterima
    if (!eoAktif.diterima_pada)
      await API.put(`${URL_ESTIMASI}/${eoAktif.id}/terima`);
    await bukaEstimasi(eoAktif.id);
  } catch (err) {
    eoFokusBerikut = null;
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
document
  .getElementById("eo-kembali")
  .addEventListener("click", kembaliKeDaftarEstimasi);
muatEstimasi();
