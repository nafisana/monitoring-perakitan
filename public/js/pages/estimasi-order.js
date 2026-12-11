// Halaman PPIC: periksa estimasi yang sudah dikirim marketing
const URL_ESTIMASI = "/api/form-estimasi";
const URL_BRAND = "/api/brand";

let semuaEstimasi = [];
let semuaBrand = [];
let estimasiAktif = null; // estimasi yang sedang dibuka (lengkap dengan produk)

const tampilanDaftar = document.getElementById("tampilan-daftar");
const tampilanDetail = document.getElementById("tampilan-detail");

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

function buatInputAngka(nilai) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.className = "input-angka";
  input.value = nilai ?? 0;
  return input;
}

// ========== 1. AMBIL DATA ==========
async function muatData() {
  try {
    [semuaEstimasi, semuaBrand] = await Promise.all([
      API.get(URL_ESTIMASI),
      API.get(URL_BRAND),
    ]);
    // PPIC hanya melihat estimasi yang sudah dikirim marketing
    semuaEstimasi = semuaEstimasi.filter((e) => e.status === "dikirim");
    isiPilihanBrand();
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

function isiPilihanBrand() {
  const filter = document.getElementById("filter-brand");
  const lama = filter.value;
  filter.innerHTML = "";
  filter.add(new Option("Semua brand", ""));
  semuaBrand.forEach((b) => filter.add(new Option(b.nama_brand, b.id)));
  filter.value = lama;
}

// ========== 2. TAMPILAN DAFTAR ==========
function tampilkanDaftar() {
  const brandId = document.getElementById("filter-brand").value;
  const hasil = semuaEstimasi.filter(
    (e) => !brandId || e.brand_id === Number(brandId),
  );

  document.getElementById("jumlah-estimasi").textContent =
    `${semuaEstimasi.length} estimasi`;
  const wadah = document.getElementById("daftar-estimasi");
  wadah.innerHTML = "";

  if (hasil.length === 0) {
    wadah.innerHTML =
      '<p class="kosong">Belum ada estimasi yang dikirim marketing</p>';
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
    nama.textContent = `${e.nama_brand} · Periode ${formatPeriode(e.periode)}`;
    judul.append(sub, nama);
    kepala.appendChild(judul);

    kartu.appendChild(kepala);
    wadah.appendChild(kartu);
  });
}

// ========== 3. TAMPILAN DETAIL ==========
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
  document.getElementById("detail-no-order").textContent = e.no_order;
  document.getElementById("detail-judul").textContent =
    `${e.nama_brand} · Periode ${formatPeriode(e.periode)}`;

  // Progres: berapa baris yang sudah diterima / ditolak
  const sudah = e.produk.filter((p) => p.status_ppic !== "menunggu").length;
  const progres = document.getElementById("detail-progres");
  progres.textContent = `${sudah} / ${e.produk.length} diperiksa`;
  progres.classList.toggle("selesai", sudah === e.produk.length);

  const total = (kolom) =>
    e.produk.reduce((jml, p) => jml + Number(p[kolom] || 0), 0);
  const info = document.getElementById("detail-info");
  info.innerHTML = "";
  info.append(
    buatSpek("Brand", e.nama_brand),
    buatSpek("Periode", formatPeriode(e.periode)),
    buatSpek("Dikirim pada", formatTanggal(e.dikirim_pada)),
    buatSpek("Total estimasi", total("qty_marketing")),
    buatSpek("Total rakit minggu depan", total("rakit_minggu_depan")),
  );

  tampilkanTabel();
}

function tampilkanTabel() {
  const tbody = document.getElementById("tabel-ppic");
  tbody.innerHTML = "";

  if (estimasiAktif.produk.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 8;
    td.className = "kosong";
    td.textContent = "Estimasi ini tidak berisi produk.";
    return;
  }

  estimasiAktif.produk.forEach((p) => {
    const tr = tbody.insertRow();
    const ditolak = p.status_ppic === "ditolak";

    // Sorot baris kalau angka PPIC berbeda dari estimasi marketing
    if (Number(p.rakit_minggu_depan) !== Number(p.qty_marketing)) {
      tr.classList.add("beda");
    }

    const tdKode = buatSel(p.kode_produk || "-");
    tdKode.className = "kode-item";

    // Kotak isian angka rakit dan keterangan
    const inputDepan = buatInputAngka(p.rakit_minggu_depan);
    const inputSisa = buatInputAngka(p.rakit_sisa_minggu_ini);
    const inputKet = document.createElement("input");
    inputKet.type = "text";
    inputKet.className = "input-keterangan";
    inputKet.placeholder = "Keterangan...";
    inputKet.value = p.keterangan || "";
    // Saat ditolak, angka dikunci di 0
    inputDepan.disabled = ditolak;
    inputSisa.disabled = ditolak;

    const tdDepan = document.createElement("td");
    tdDepan.appendChild(inputDepan);
    const tdSisa = document.createElement("td");
    tdSisa.appendChild(inputSisa);
    const tdKet = document.createElement("td");
    tdKet.appendChild(inputKet);

    const tdStatus = buatSel(p.status_ppic);
    tdStatus.className = `ppic-${p.status_ppic}`;

    // Tombol ✓ terima dan ✗ tolak
    const tdAksi = document.createElement("td");
    const aksi = document.createElement("div");
    aksi.className = "aksi-ppic";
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
    tdAksi.appendChild(aksi);

    tr.append(
      tdKode,
      buatSel(p.nama_produk),
      buatSel(p.qty_marketing),
      tdDepan,
      tdSisa,
      tdKet,
      tdStatus,
      tdAksi,
    );
  });
}

// ========== 4. TERIMA / TOLAK SATU BARIS ==========
async function simpanBaris(p, status, inputDepan, inputSisa, inputKet) {
  const keterangan = inputKet.value.trim();

  if (status === "ditolak" && !keterangan) {
    tampilkanPesan(
      "pesan",
      "Isi keterangan dulu sebelum menolak, misalnya alasan penolakannya.",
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
    await bukaDetail(estimasiAktif.id); // muat ulang supaya angka & progres terbaru
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
document
  .getElementById("tombol-kembali")
  .addEventListener("click", kembaliKeDaftar);
document
  .getElementById("filter-brand")
  .addEventListener("change", tampilkanDaftar);
muatData();
