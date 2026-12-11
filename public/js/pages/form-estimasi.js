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

// ========== FUNGSI BANTU ==========
// "2026-12-10" -> "10 Des 2026"
function formatTanggal(teks) {
  if (!teks) return "-";
  const t = new Date(String(teks).slice(0, 10) + "T00:00:00");
  return t.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Geser tanggal ke hari Senin di minggu itu: "2026-12-16" -> "2026-12-14"
function keSenin(teks) {
  const t = new Date(teks + "T00:00:00");
  const hari = t.getDay(); // 0 = Minggu, 1 = Senin, ... 6 = Sabtu
  const mundur = hari === 0 ? 6 : hari - 1;
  t.setDate(t.getDate() - mundur);
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${bulan}-${tgl}`;
}

// "2026-12-14" -> "14–19 Des 2026" (Senin–Sabtu)
function formatPeriode(teks) {
  if (!teks) return "-";
  const senin = new Date(String(teks).slice(0, 10) + "T00:00:00");
  const sabtu = new Date(senin);
  sabtu.setDate(senin.getDate() + 5);
  const akhir = sabtu.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${senin.getDate()}–${akhir}`;
}

// Senin minggu ini, dalam bentuk "YYYY-MM-DD"
function seninMingguIni() {
  const t = new Date();
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return keSenin(`${t.getFullYear()}-${bulan}-${tgl}`);
}

// Geser tanggal "YYYY-MM-DD" sebanyak n minggu (n boleh negatif)
function geserMinggu(teks, n) {
  const t = new Date(teks + "T00:00:00");
  t.setDate(t.getDate() + n * 7);
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${bulan}-${tgl}`;
}

function buatLencanaStatus(status) {
  const span = document.createElement("span");
  span.className = `lencana-status status-${status}`;
  span.textContent = status === "draft" ? "Draft" : "Dikirim";
  return span;
}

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
    .filter(
      (e) =>
        (!status || e.status === status) &&
        (periode === "semua" ||
          (String(e.periode).slice(0, 10) >= awal &&
            String(e.periode).slice(0, 10) <= akhir)),
    )
    // periode terbaru di atas
    .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));

  document.getElementById("jumlah-estimasi").textContent =
    `${semuaEstimasi.length} estimasi`;
  const wadah = document.getElementById("daftar-estimasi");
  wadah.innerHTML = "";

  if (hasil.length === 0) {
    wadah.innerHTML = '<p class="kosong">Belum ada estimasi</p>';
    return;
  }

  hasil.forEach((e) => {
    const kartu = document.createElement("div");
    kartu.className = "kartu-data kartu-estimasi";
    kartu.addEventListener("click", () => bukaDetail(e.id));

    const kepala = document.createElement("div");
    kepala.className = "kepala-kartu";
    const judul = document.createElement("div");
    const sub = document.createElement("div");
    sub.className = "subjudul-kartu";
    sub.textContent = e.no_order;
    const nama = document.createElement("div");
    nama.className = "judul-kartu";
    nama.textContent = `Periode ${formatPeriode(e.periode)}`;
    judul.append(sub, nama);
    // Kanan kartu: label status, plus tombol Hapus kalau masih draft
    const kanan = document.createElement("div");
    kanan.className = "aksi-kartu";
    kanan.appendChild(buatLencanaStatus(e.status));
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
  modalBuat.showModal();
}

async function simpanEstimasiBaru(event) {
  event.preventDefault();
  try {
    const baru = await API.post(URL_ESTIMASI, {
      brand_id: BRAND_ID, // otomatis dari kartu brand yang diklik
      // tanggal apa pun yang dipilih, disimpan sebagai hari Senin minggu itu
      periode: keSenin(document.getElementById("buat-periode").value),
    });
    modalBuat.close();
    tampilkanPesan(
      "pesan",
      `Estimasi ${baru.no_order} dibuat. Silakan tambah produk.`,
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

  document.getElementById("detail-no-order").textContent = e.no_order;
  document.getElementById("detail-judul").textContent =
    `${e.nama_brand} · Periode ${formatPeriode(e.periode)}`;

  const status = document.getElementById("detail-status");
  status.className = `lencana-status status-${e.status}`;
  status.textContent = draft ? "Draft" : "Dikirim";

  // Tombol kirim & bagian tambah hanya saat draft
  document.getElementById("tombol-kirim").hidden = !draft;
  document.getElementById("bagian-tambah").hidden = !draft;
  document.getElementById("cari-produk").value = "";
  document.getElementById("hasil-produk").innerHTML = "";

  // Info ringkas
  const totalQty = e.produk.reduce(
    (jml, p) => jml + Number(p.qty_marketing),
    0,
  );
  const info = document.getElementById("detail-info");
  info.innerHTML = "";
  info.append(
    buatSpek("Periode", formatPeriode(e.periode)),
    buatSpek("Jumlah produk", e.produk.length),
    buatSpek("Total qty (karton)", totalQty),
    buatSpek(
      "Dikirim pada",
      e.dikirim_pada ? formatTanggal(e.dikirim_pada) : "-",
    ),
  );

  tampilkanTabelDetail();
}

function tampilkanTabelDetail() {
  const e = estimasiAktif;
  const draft = e.status === "draft";

  // Kepala tabel: saat dikirim, tampilkan juga hasil PPIC
  const judulKolom = draft
    ? ["Kode produk", "Nama produk", "Estimasi", ""]
    : [
        "Kode produk",
        "Nama produk",
        "Estimasi",
        "Rakit mgg depan",
        "Sisa mgg ini",
        "Status PPIC",
        "Keterangan",
      ];
  const thead = document.getElementById("kepala-tabel-detail");
  thead.innerHTML = "";
  const trKepala = thead.insertRow();
  judulKolom.forEach((t) => {
    const th = document.createElement("th");
    th.textContent = t;
    trKepala.appendChild(th);
  });

  const tbody = document.getElementById("tabel-detail");
  tbody.innerHTML = "";

  if (e.produk.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = judulKolom.length;
    td.className = "kosong";
    td.textContent = "Belum ada produk. Cari produk di atas untuk menambahkan.";
    return;
  }

  e.produk.forEach((p) => {
    const tr = tbody.insertRow();
    const tdKode = buatSel(p.kode_produk || "-");
    tdKode.className = "kode-item";
    tr.append(tdKode, buatSel(p.nama_produk));

    if (draft) {
      // Qty bisa diubah langsung, tersimpan saat kursor keluar dari kotak
      const tdQty = document.createElement("td");
      const qty = document.createElement("input");
      qty.type = "number";
      qty.min = "0";
      qty.className = "input-qty";
      qty.value = p.qty_marketing;
      qty.addEventListener("change", () => ubahQty(p, qty.value));
      tdQty.appendChild(qty);

      const tdAksi = document.createElement("td");
      tdAksi.className = "aksi-item";
      tdAksi.appendChild(
        buatTombol("Hapus", () => hapusBaris(p), "tolak kecil"),
      );
      tr.append(tdQty, tdAksi);
    } else {
      const tdStatus = buatSel(p.status_ppic);
      tdStatus.className = `ppic-${p.status_ppic}`;
      tr.append(
        buatSel(p.qty_marketing),
        buatSel(p.rakit_minggu_depan),
        buatSel(p.rakit_sisa_minggu_ini),
        tdStatus,
        buatSel(p.keterangan || "-"),
      );
    }
  });
}

// ========== 5. TAMBAH / UBAH / HAPUS PRODUK (saat draft) ==========
function tampilkanHasilProduk() {
  const kata = document
    .getElementById("cari-produk")
    .value.trim()
    .toUpperCase();
  const wadah = document.getElementById("hasil-produk");
  wadah.innerHTML = "";
  if (!kata) return;

  const sudahAda = estimasiAktif.produk.map((p) => p.produk_id);
  const hasil = semuaProduk // sudah hanya produk brand ini
    .filter((p) => !sudahAda.includes(p.id))
    .filter((p) =>
      `${p.kode_produk || ""} ${p.nama_produk}`.toUpperCase().includes(kata),
    )
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Produk tidak ditemukan</div>';
    return;
  }
  hasil.forEach((p) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    const kode = document.createElement("strong");
    kode.textContent = p.kode_produk || "-";
    baris.append(kode, `  ${p.nama_produk}`);
    baris.addEventListener("click", () => tambahProduk(p));
    wadah.appendChild(baris);
  });
}

async function tambahProduk(p) {
  const qty = await mintaAngka("Estimasi", `${p.nama_produk} (karton)`, 0);
  if (qty === null) return; // dibatalkan
  try {
    await API.post(`${URL_ESTIMASI}/${estimasiAktif.id}/produk`, {
      produk_id: p.id,
      qty_marketing: qty,
    });
    await bukaDetail(estimasiAktif.id);
    document.getElementById("cari-produk").focus();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

async function ubahQty(p, qtyBaru) {
  try {
    await API.put(`${URL_ESTIMASI}/produk/${p.id}/marketing`, {
      qty_marketing: Number(qtyBaru) || 0,
    });
    p.qty_marketing = Number(qtyBaru) || 0;
    tampilkanDetail(); // perbarui total qty
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

async function hapusBaris(p) {
  if (!(await konfirmasi(`Hapus ${p.nama_produk} dari estimasi?`))) return;
  try {
    await API.hapus(`${URL_ESTIMASI}/produk/${p.id}`);
    await bukaDetail(estimasiAktif.id);
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 6. KIRIM KE PPIC ==========
async function kirimEstimasi() {
  if (estimasiAktif.produk.length === 0) {
    tampilkanPesan(
      "pesan",
      "Tambahkan minimal satu produk sebelum mengirim",
      "error",
    );
    return;
  }
  if (
    !(await konfirmasi(
      "Kirim estimasi ke PPIC? Setelah dikirim, estimasi tidak bisa diubah lagi.",
      "Ya, kirim",
    ))
  )
    return;
  try {
    await API.put(`${URL_ESTIMASI}/${estimasiAktif.id}/kirim`);
    tampilkanPesan("pesan", "Estimasi berhasil dikirim ke PPIC");
    await bukaDetail(estimasiAktif.id);
  } catch (err) {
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
const inputCariProduk = document.getElementById("cari-produk");
inputCariProduk.addEventListener("input", tampilkanHasilProduk);
inputCariProduk.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const pertama = document.querySelector("#hasil-produk .hasil-baris");
  if (pertama) pertama.click();
});
muatData();
