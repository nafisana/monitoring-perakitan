// Halaman Form Estimasi per brand
// Brand diambil dari alamat halaman, contoh: form-estimasi-brand.html?brand=1
const BRAND_ID = Number(new URLSearchParams(location.search).get("brand"));
const URL_ESTIMASI = "/api/form-estimasi";
const URL_BRAND = "/api/brand";
const URL_PRODUK = "/api/produk";

let semuaEstimasi = []; // hanya estimasi brand ini
let semuaProduk = []; // hanya produk brand ini
let estimasiAktif = null; // estimasi yang sedang dibuka (lengkap dengan produk)

const tampilanDaftar = document.getElementById("tampilan-daftar");
const tampilanDetail = document.getElementById("tampilan-detail");
const modalBuat = document.getElementById("modal-buat");
const modalRevisi = document.getElementById("modal-revisi");

// ========== FUNGSI BANTU: TANGGAL ==========
// Ubah Date jadi "YYYY-MM-DD"
function keTeksTanggal(t) {
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${bulan}-${tgl}`;
}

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

// Tampilkan periode: "14–19 Des 2026". Kalau beda bulan: "28 Des 2026 – 2 Jan 2027"
function formatPeriode(mulai, selesai) {
  if (!mulai) return "-";
  const dari = new Date(String(mulai).slice(0, 10) + "T00:00:00");
  // Data lama tanpa tanggal selesai: anggap Senin–Sabtu
  const sampai = selesai
    ? new Date(String(selesai).slice(0, 10) + "T00:00:00")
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

// Senin minggu ini, dalam bentuk "YYYY-MM-DD" (dipakai filter 4 minggu)
function seninMingguIni() {
  const t = new Date();
  const hari = t.getDay(); // 0 = Minggu, 1 = Senin, ... 6 = Sabtu
  t.setDate(t.getDate() - (hari === 0 ? 6 : hari - 1));
  return keTeksTanggal(t);
}

// Geser tanggal "YYYY-MM-DD" sebanyak n minggu (n boleh negatif)
function geserMinggu(teks, n) {
  const t = new Date(teks + "T00:00:00");
  t.setDate(t.getDate() + n * 7);
  return keTeksTanggal(t);
}

// ========== FUNGSI BANTU: TAMPILAN ==========
// Nama status yang tampil di lencana
const NAMA_STATUS = {
  draft: "Draft",
  dikirim: "Dikirim",
  digantikan: "Digantikan",
};

function buatLencanaStatus(status) {
  const span = document.createElement("span");
  span.className = `lencana-status status-${status}`;
  span.textContent = NAMA_STATUS[status] || status;
  return span;
}

// Kotak info kecil (label + nilai) di halaman detail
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

// ========== 1. AMBIL DATA ==========
async function muatData() {
  try {
    const [estimasi, semuaBrand, produk] = await Promise.all([
      API.get(URL_ESTIMASI),
      API.get(URL_BRAND),
      API.get(URL_PRODUK),
    ]);

    // Judul halaman = nama brand
    const brand = semuaBrand.find((b) => b.id === BRAND_ID);
    if (!brand) {
      tampilkanPesan("pesan", "Brand tidak ditemukan", "error");
      return;
    }
    document.getElementById("judul-brand").textContent = brand.nama_brand;
    document.getElementById("judul-modal-buat").textContent =
      `Buat Estimasi ${brand.nama_brand}`;
    document.title = `Form Estimasi · ${brand.nama_brand}`;

    // Hanya data milik brand ini
    semuaEstimasi = estimasi.filter((e) => e.brand_id === BRAND_ID);
    semuaProduk = produk.filter((p) => p.brand_id === BRAND_ID);
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 2. TAMPILAN DAFTAR ==========
function tampilkanDaftar() {
  const status = document.getElementById("filter-status").value;
  const periode = document.getElementById("filter-periode").value;

  // 4 minggu: 2 minggu lalu, minggu ini, dan minggu depan
  const senin = seninMingguIni();
  const awal = geserMinggu(senin, -2);
  const akhir = geserMinggu(senin, 1);

  const hasil = semuaEstimasi
    .filter((e) =>
      // Default: hanya yang berlaku (form digantikan disembunyikan)
      status ? e.status === status : e.status !== "digantikan",
    )
    .filter(
      (e) =>
        periode === "semua" ||
        (String(e.periode).slice(0, 10) >= awal &&
          String(e.periode).slice(0, 10) <= akhir),
    )
    // periode terbaru di atas
    .sort(
      (a, b) =>
        String(b.periode).localeCompare(String(a.periode)) || b.id - a.id,
    );

  const jumlahBerlaku = semuaEstimasi.filter(
    (e) => e.status !== "digantikan",
  ).length;
  document.getElementById("jumlah-estimasi").textContent =
    `${jumlahBerlaku} estimasi`;
  const wadah = document.getElementById("daftar-estimasi");
  wadah.innerHTML = "";

  if (hasil.length === 0) {
    wadah.innerHTML = '<p class="kosong">Belum ada estimasi</p>';
    return;
  }

  hasil.forEach((e) => {
    const kartu = document.createElement("div");
    kartu.className = "kartu-data kartu-estimasi";
    if (e.status === "digantikan") kartu.classList.add("digantikan");
    kartu.addEventListener("click", () => bukaDetail(e.id));

    const kepala = document.createElement("div");
    kepala.className = "kepala-kartu";
    const judul = document.createElement("div");

    // Baris kecil: nomor order + "· Revisi ke-1" (teks, bukan lencana)
    const sub = document.createElement("div");
    sub.className = "subjudul-kartu";
    sub.textContent = e.no_order;
    if (e.revisi_ke > 0) {
      const teksRevisi = document.createElement("span");
      teksRevisi.className = "teks-revisi";
      teksRevisi.textContent = ` · Revisi ke-${e.revisi_ke}`;
      sub.appendChild(teksRevisi);
    }

    const nama = document.createElement("div");
    nama.className = "judul-kartu";
    nama.textContent = `Periode ${formatPeriode(e.periode, e.periode_selesai)}`;
    judul.append(sub, nama);

    if (e.revisi_ke > 0 && e.alasan_revisi) {
      const alasan = document.createElement("div");
      alasan.className = "alasan-kartu";
      alasan.textContent = `Alasan revisi: ${e.alasan_revisi}`;
      judul.appendChild(alasan);
    }

    // Kanan kartu: SATU lencana status (+ tombol Hapus kalau draft)
    const kanan = document.createElement("div");
    kanan.className = "aksi-kartu";
    if (e.status === "dikirim" && e.diterima_pada) {
      const diterima = document.createElement("span");
      diterima.className = "lencana-status status-diterima";
      diterima.textContent = "Diterima PPIC";
      kanan.appendChild(diterima);
    } else {
      kanan.appendChild(buatLencanaStatus(e.status));
    }
    if (e.status === "draft") {
      const tombolHapus = buatTombol(
        "Hapus",
        (event) => {
          event.stopPropagation(); // supaya kartu tidak ikut terbuka
          hapusEstimasi(e);
        },
        "tolak",
      );
      kanan.appendChild(tombolHapus);
    }
    kepala.append(judul, kanan);

    kartu.appendChild(kepala);
    wadah.appendChild(kartu);
  });
}

// ========== 3. BUAT ESTIMASI BARU ==========
function bukaModalBuat() {
  document.getElementById("buat-periode").value = "";
  document.getElementById("buat-periode-selesai").value = "";
  modalBuat.showModal();
}

async function simpanEstimasiBaru(event) {
  event.preventDefault();
  const periode = document.getElementById("buat-periode").value;
  const periode_selesai = document.getElementById("buat-periode-selesai").value;
  if (periode_selesai < periode) {
    tampilkanPesan(
      "pesan",
      "Tanggal sampai tidak boleh sebelum tanggal dari",
      "error",
    );
    return;
  }

  // Satu periode, satu form aktif: kalau sudah ada, tawarkan buka form itu
  const sudahAda = semuaEstimasi.find(
    (e) =>
      e.status !== "digantikan" &&
      String(e.periode).slice(0, 10) === periode &&
      String(e.periode_selesai).slice(0, 10) === periode_selesai,
  );
  if (sudahAda) {
    modalBuat.close();
    const teks =
      sudahAda.status === "dikirim"
        ? `Periode ini sudah ada form terkirim (${sudahAda.no_order}). Buka form itu untuk membuat revisi?`
        : `Periode ini sudah ada draft (${sudahAda.no_order}). Buka draft itu?`;
    if (await konfirmasi(teks, "Buka form")) bukaDetail(sudahAda.id);
    return;
  }

  try {
    const baru = await API.post(URL_ESTIMASI, {
      brand_id: BRAND_ID, // otomatis dari kartu brand yang diklik
      periode, // tanggal persis seperti yang diisi
      periode_selesai,
    });
    modalBuat.close();
    tampilkanPesan(
      "pesan",
      `Estimasi ${baru.no_order} dibuat. Silakan isi angka estimasinya.`,
    );
    await muatData();
    bukaDetail(baru.id);
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Hapus estimasi (hanya draft)
async function hapusEstimasi(e) {
  if (
    !(await konfirmasi(`Hapus estimasi ${e.no_order} beserta semua produknya?`))
  )
    return;
  try {
    await API.hapus(`${URL_ESTIMASI}/${e.id}`);
    tampilkanPesan("pesan", "Estimasi berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 4. TAMPILAN DETAIL ==========
async function bukaDetail(id) {
  try {
    estimasiAktif = await API.get(`${URL_ESTIMASI}/${id}`);
    tampilanDaftar.hidden = true;
    tampilanDetail.hidden = false;
    tampilkanDetail();
    window.scrollTo(0, 0);
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

function kembaliKeDaftar() {
  estimasiAktif = null;
  tampilanDetail.hidden = true;
  tampilanDaftar.hidden = false;
  muatData();
}

function tampilkanDetail() {
  const e = estimasiAktif;
  const draft = e.status === "draft";

  // Nomor order + "· Revisi ke-1" (teks, bukan lencana)
  const noOrder = document.getElementById("detail-no-order");
  noOrder.textContent = e.no_order;
  if (e.revisi_ke > 0) {
    const teksRevisi = document.createElement("span");
    teksRevisi.className = "teks-revisi";
    teksRevisi.textContent = ` · Revisi ke-${e.revisi_ke}`;
    noOrder.appendChild(teksRevisi);
  }
  document.getElementById("detail-judul").textContent =
    `${e.nama_brand} · Periode ${formatPeriode(e.periode, e.periode_selesai)}`;

  // SATU lencana status: Draft / Dikirim / Diterima PPIC / Digantikan
  const status = document.getElementById("detail-status");
  if (e.status === "dikirim" && e.diterima_pada) {
    status.className = "lencana-status status-diterima";
    status.textContent = "Diterima PPIC";
  } else {
    status.className = `lencana-status status-${e.status}`;
    status.textContent = NAMA_STATUS[e.status] || e.status;
  }

  // Catatan: alasan revisi, atau keterangan form sudah digantikan
  const catatan = document.getElementById("detail-catatan");
  catatan.className = "catatan-revisi";
  if (e.status === "digantikan") {
    catatan.classList.add("abu");
    catatan.textContent =
      "Form ini sudah digantikan oleh revisi dan tidak berlaku lagi.";
    catatan.hidden = false;
  } else if (e.revisi_ke > 0) {
    catatan.textContent = `Alasan revisi: ${e.alasan_revisi || "-"}`;
    catatan.hidden = false;
  } else {
    catatan.hidden = true;
  }

  // Tombol: Kirim saat draft, Buat Revisi saat dikirim
  document.getElementById("tombol-kirim").hidden = !draft;
  document.getElementById("tombol-revisi").hidden = e.status !== "dikirim";

  // Info ringkas
  const info = document.getElementById("detail-info");
  info.innerHTML = "";
  info.append(
    buatSpek("Periode", formatPeriode(e.periode, e.periode_selesai)),
    buatSpek("Jumlah produk", jumlahProdukTerisi()),
    buatSpek("Dikirim pada", formatWaktu(e.dikirim_pada)),
    buatSpek("Diterima PPIC", formatWaktu(e.diterima_pada)),
  );

  tampilkanTabelDetail();
}

// Isi sel estimasi (teks). Kalau berubah dari versi sebelumnya,
// angka lama ditulis kecil di bawahnya: "36" lalu "Sebelumnya: 30"
function isiQtyDenganPerubahan(td, qtyLama, isiBaru) {
  td.append(String(isiBaru));
  const berubah = qtyLama !== undefined && Number(qtyLama) !== Number(isiBaru);
  if (berubah) {
    const ket = document.createElement("div");
    ket.className = "qty-sebelumnya";
    ket.textContent = `Sebelumnya: ${qtyLama}`;
    td.append(ket);
  }
}

// Keterangan kecil di bawah nama produk: "Produk baru / Dihapus pada revisi ini"
function buatTandaPerubahan(teks, jenis) {
  const span = document.createElement("span");
  span.className = `tanda-perubahan ${jenis}`;
  span.textContent = teks;
  return span;
}

// Jumlah produk yang estimasinya diisi (lebih dari 0)
function jumlahProdukTerisi() {
  return estimasiAktif.produk.filter((p) => Number(p.qty_marketing) > 0).length;
}

// Perbarui kotak "Jumlah produk" tanpa menggambar ulang tabel
function perbaruiJumlahProduk() {
  const kotak = [...document.querySelectorAll("#detail-info .spek-kotak")].find(
    (k) => k.querySelector(".spek-label").textContent === "Jumlah produk",
  );
  if (kotak)
    kotak.querySelector(".spek-nilai").textContent = jumlahProdukTerisi();
}

// Semua produk brand ini, urut kode produk (JSP T-2 sebelum JSP T-10)
function produkUrutKode() {
  return [...semuaProduk].sort((a, b) =>
    String(a.kode_produk || "").localeCompare(
      String(b.kode_produk || ""),
      "id",
      { numeric: true },
    ),
  );
}

function tampilkanTabelDetail() {
  if (estimasiAktif.status === "draft") tampilkanTabelDraft();
  else tampilkanTabelTerkirim();
}

// Isi kepala tabel
function isiKepalaTabel(judulKolom) {
  const thead = document.getElementById("kepala-tabel-detail");
  thead.innerHTML = "";
  const trKepala = thead.insertRow();
  judulKolom.forEach((t) => {
    const th = document.createElement("th");
    th.textContent = t;
    trKepala.appendChild(th);
  });
}

// Warna baris draft revisi: baru / berubah / dihapus dibanding versi sebelumnya
function warnaiBarisDraft(tr, qtyLama, qtySekarang) {
  tr.className = "";
  if (qtyLama === undefined) {
    if (qtySekarang > 0 && estimasiAktif.revisi_ke > 0)
      tr.className = "baris-baru";
  } else if (qtySekarang === 0) {
    tr.className = "baris-dihapus";
  } else if (Number(qtyLama) !== qtySekarang) {
    tr.className = "baris-berubah";
  }
}

// ----- Saat DRAFT: semua produk brand tampil, marketing tinggal isi angka -----
function tampilkanTabelDraft() {
  const e = estimasiAktif;
  const adaRevisi = e.revisi_ke > 0;
  isiKepalaTabel(["Kode produk", "Nama produk", "Estimasi"]);

  // Qty versi sebelumnya per produk (untuk highlight perubahan revisi)
  const qtySebelumnya = {};
  (e.produk_sebelumnya || []).forEach(
    (p) => (qtySebelumnya[p.produk_id] = p.qty_marketing),
  );

  const tbody = document.getElementById("tabel-detail");
  tbody.innerHTML = "";

  const daftar = produkUrutKode();
  if (daftar.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 3;
    td.className = "kosong";
    td.textContent =
      "Brand ini belum punya produk. Tambahkan dulu di halaman Produk.";
    return;
  }

  daftar.forEach((produk) => {
    const baris = e.produk.find((p) => p.produk_id === produk.id); // undefined = belum diisi
    const qtyAwal = baris ? Number(baris.qty_marketing) : 0;
    const qtyLama = adaRevisi ? qtySebelumnya[produk.id] : undefined;

    const tr = tbody.insertRow();
    warnaiBarisDraft(tr, qtyLama, qtyAwal);

    const tdKode = buatSel(produk.kode_produk || "-");
    tdKode.className = "kode-item";
    const tdNama = buatSel(produk.nama_produk);

    // Kotak angka: kosong = tidak ada estimasi. Tersimpan saat kursor keluar dari kotak.
    const tdQty = document.createElement("td");
    const qty = document.createElement("input");
    qty.type = "number";
    qty.min = "0";
    qty.className = "input-qty";
    qty.value = qtyAwal > 0 ? qtyAwal : "";
    qty.addEventListener("change", () => simpanQty(produk, qty, tr, qtyLama));
    // Enter = simpan, lalu kursor pindah ke produk berikutnya (seperti Excel)
    qty.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const semuaKotak = [
        ...document.querySelectorAll("#tabel-detail .input-qty"),
      ];
      const berikut = semuaKotak[semuaKotak.indexOf(qty) + 1];
      if (berikut) {
        berikut.focus(); // kotak ini kehilangan fokus -> event "change" -> tersimpan
        berikut.select();
      } else {
        qty.blur();
      }
    });
    tdQty.appendChild(qty);

    // Revisi: tampilkan angka versi sebelumnya kalau berubah
    if (qtyLama !== undefined && Number(qtyLama) !== qtyAwal) {
      const ket = document.createElement("div");
      ket.className = "qty-sebelumnya";
      ket.textContent = `Sebelumnya: ${qtyLama}`;
      tdQty.appendChild(ket);
    }

    tr.append(tdKode, tdNama, tdQty);
  });
}

// ----- Saat DIKIRIM / DIGANTIKAN: hanya produk yang ada di form + hasil PPIC -----
function tampilkanTabelTerkirim() {
  const e = estimasiAktif;
  const adaRevisi = e.revisi_ke > 0;
  const judulKolom = [
    "Kode produk",
    "Nama produk",
    "Estimasi",
    "Rakit minggu depan",
    "Rakit minggu ini",
    "Status PPIC",
    "Keterangan",
  ];
  isiKepalaTabel(judulKolom);

  const qtySebelumnya = {};
  (e.produk_sebelumnya || []).forEach(
    (p) => (qtySebelumnya[p.produk_id] = p.qty_marketing),
  );

  const tbody = document.getElementById("tabel-detail");
  tbody.innerHTML = "";

  if (e.produk.length === 0 && !adaRevisi) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = judulKolom.length;
    td.className = "kosong";
    td.textContent = "Form ini tidak berisi produk.";
    return;
  }

  e.produk.forEach((p) => {
    const tr = tbody.insertRow();
    const qtyLama = adaRevisi ? qtySebelumnya[p.produk_id] : undefined;
    const produkBaru =
      adaRevisi && qtyLama === undefined && Number(p.qty_marketing) > 0;
    if (produkBaru) tr.className = "baris-baru";
    else if (
      qtyLama !== undefined &&
      Number(qtyLama) !== Number(p.qty_marketing)
    )
      tr.className = "baris-berubah";

    const tdKode = buatSel(p.kode_produk || "-");
    tdKode.className = "kode-item";
    const tdNama = buatSel(p.nama_produk);
    if (produkBaru)
      tdNama.appendChild(
        buatTandaPerubahan("Produk baru pada revisi ini", "baru"),
      );

    // Estimasi 0 = baris yang ditambahkan PPIC, tampil "-"
    const tdQty = document.createElement("td");
    const qtyTampil = Number(p.qty_marketing) > 0 ? p.qty_marketing : "-";
    isiQtyDenganPerubahan(tdQty, qtyLama, qtyTampil);

    const tdStatus = buatSel(p.status_ppic);
    tdStatus.className = `ppic-${p.status_ppic}`;
    tr.append(
      tdKode,
      tdNama,
      tdQty,
      buatSel(p.rakit_minggu_depan),
      buatSel(p.rakit_sisa_minggu_ini),
      tdStatus,
      buatSel(p.keterangan || "-"),
    );
  });

  // Produk yang ada di versi sebelumnya tapi dihapus di revisi ini
  if (adaRevisi) {
    const idSekarang = e.produk.map((p) => p.produk_id);
    e.produk_sebelumnya
      .filter(
        (p) => !idSekarang.includes(p.produk_id) && Number(p.qty_marketing) > 0,
      )
      .forEach((p) => {
        const tr = tbody.insertRow();
        tr.className = "baris-dihapus";
        const tdNama = buatSel(p.nama_produk);
        tdNama.appendChild(
          buatTandaPerubahan("Dihapus pada revisi ini", "dihapus"),
        );
        tr.append(
          buatSel(p.kode_produk || "-"),
          tdNama,
          buatSel(p.qty_marketing),
        );
        for (let i = 3; i < judulKolom.length; i++) tr.append(buatSel(""));
      });
  }
}

// ========== 5. SIMPAN ANGKA ESTIMASI (saat draft) ==========
// - Diisi angka > 0 dan produk belum ada di form -> tambah
// - Diisi angka > 0 dan produk sudah ada         -> ubah
// - Dikosongkan / 0 dan produk sudah ada         -> hapus dari form
async function simpanQty(produk, input, tr, qtyLama) {
  const qtyBaru = Number(input.value) || 0;
  const baris = estimasiAktif.produk.find((p) => p.produk_id === produk.id);

  try {
    if (qtyBaru > 0 && !baris) {
      await API.post(`${URL_ESTIMASI}/${estimasiAktif.id}/produk`, {
        produk_id: produk.id,
        qty_marketing: qtyBaru,
      });
    } else if (qtyBaru > 0 && baris) {
      await API.put(`${URL_ESTIMASI}/produk/${baris.id}/marketing`, {
        qty_marketing: qtyBaru,
      });
    } else if (baris) {
      await API.hapus(`${URL_ESTIMASI}/produk/${baris.id}`);
    }
    if (qtyBaru === 0) input.value = "";

    // Ambil ulang daftar produk form (tabel tidak digambar ulang, supaya kursor tidak pindah)
    const terbaru = await API.get(`${URL_ESTIMASI}/${estimasiAktif.id}`);
    estimasiAktif.produk = terbaru.produk;
    warnaiBarisDraft(tr, qtyLama, qtyBaru);
    perbaruiJumlahProduk();
  } catch (err) {
    // Gagal: kembalikan angka lama di kotak
    input.value =
      baris && Number(baris.qty_marketing) > 0 ? baris.qty_marketing : "";
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 6. KIRIM KE PPIC ==========
async function kirimEstimasi() {
  if (jumlahProdukTerisi() === 0) {
    tampilkanPesan(
      "pesan",
      "Isi estimasi minimal satu produk sebelum mengirim",
      "error",
    );
    return;
  }
  const teks =
    estimasiAktif.revisi_ke > 0
      ? "Kirim revisi ke PPIC? Form sebelumnya akan otomatis tidak berlaku, dan revisi ini tidak bisa diubah lagi."
      : "Kirim estimasi ke PPIC? Setelah dikirim, estimasi tidak bisa diubah lagi.";
  if (!(await konfirmasi(teks, "Ya, kirim"))) return;
  try {
    // Baris berisi 0 (misalnya salinan dari revisi) dibuang dulu supaya tidak ikut terkirim
    for (const p of estimasiAktif.produk.filter(
      (p) => Number(p.qty_marketing) === 0,
    )) {
      await API.hapus(`${URL_ESTIMASI}/produk/${p.id}`);
    }
    await API.put(`${URL_ESTIMASI}/${estimasiAktif.id}/kirim`);
    tampilkanPesan("pesan", "Estimasi berhasil dikirim ke PPIC");
    await bukaDetail(estimasiAktif.id);
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 7. BUAT REVISI (form yang sudah dikirim) ==========
function bukaModalRevisi() {
  document.getElementById("alasan-revisi").value = "";
  modalRevisi.showModal();
}

async function simpanRevisi(event) {
  event.preventDefault();
  const alasan = document.getElementById("alasan-revisi").value.trim();
  if (!alasan) {
    tampilkanPesan("pesan", "Isi alasan revisi dulu", "error");
    return;
  }
  try {
    const baru = await API.post(`${URL_ESTIMASI}/${estimasiAktif.id}/revisi`, {
      alasan_revisi: alasan,
    });
    modalRevisi.close();
    tampilkanPesan(
      "pesan",
      baru.peringatan
        ? `Revisi ${baru.no_order} dibuat. Perhatian: ${baru.peringatan}`
        : `Revisi ${baru.no_order} dibuat. Ubah isinya, lalu kirim ke PPIC.`,
    );
    await bukaDetail(baru.id);
  } catch (err) {
    modalRevisi.close();
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
document.getElementById("tombol-buat").addEventListener("click", bukaModalBuat);
document
  .getElementById("form-buat")
  .addEventListener("submit", simpanEstimasiBaru);
document
  .getElementById("tombol-kembali")
  .addEventListener("click", kembaliKeDaftar);
document
  .getElementById("tombol-kirim")
  .addEventListener("click", kirimEstimasi);
document
  .getElementById("tombol-revisi")
  .addEventListener("click", bukaModalRevisi);
document.getElementById("form-revisi").addEventListener("submit", simpanRevisi);
document
  .getElementById("filter-periode")
  .addEventListener("change", tampilkanDaftar);
document
  .getElementById("filter-status")
  .addEventListener("change", tampilkanDaftar);
document
  .querySelectorAll(".tombol-batal")
  .forEach((btn) =>
    btn.addEventListener("click", () => btn.closest("dialog").close()),
  );
muatData();
