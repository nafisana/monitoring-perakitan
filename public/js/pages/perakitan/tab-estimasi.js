// Tab Estimasi Order: PPIC memeriksa estimasi brand ini yang sudah dikirim
// (BRAND_ID, formatPeriode ada di perakitan-brand.js)
const URL_ESTIMASI = "/api/form-estimasi"; // samakan dengan alamat API di server.js

let eoSemua = [];
let eoAktif = null; // estimasi yang sedang dibuka (lengkap dengan produk)

const eoDaftar = document.getElementById("eo-daftar");
const eoDetail = document.getElementById("eo-detail");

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
async function muatEstimasi() {
  try {
    const semua = await API.get(URL_ESTIMASI);
    // Hanya estimasi brand ini yang sudah dikirim marketing, terbaru di atas
    eoSemua = semua
      .filter((e) => e.status === "dikirim" && e.brand_id === BRAND_ID)
      .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));
    tampilkanDaftarEstimasi();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 2. TAMPILAN DAFTAR ==========
function tampilkanDaftarEstimasi() {
  document.getElementById("eo-jumlah").textContent =
    `${eoSemua.length} estimasi`;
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
    kartu.addEventListener("click", () => bukaEstimasi(e.id));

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
    kepala.appendChild(judul);

    kartu.appendChild(kepala);
    wadah.appendChild(kartu);
  });
}

// ========== 3. TAMPILAN DETAIL ==========
async function bukaEstimasi(id) {
  try {
    eoAktif = await API.get(`${URL_ESTIMASI}/${id}`);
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

function tampilkanDetailEstimasi() {
  const e = eoAktif;
  document.getElementById("eo-no-order").textContent = e.no_order;
  document.getElementById("eo-judul").textContent =
    `Periode ${formatPeriode(e.periode)}`;

  // Progres: berapa baris yang sudah diterima / ditolak
  const sudah = e.produk.filter((p) => p.status_ppic !== "menunggu").length;
  const progres = document.getElementById("eo-progres");
  progres.textContent = `${sudah} / ${e.produk.length} diperiksa`;
  progres.classList.toggle("selesai", sudah === e.produk.length);

  const total = (kolom) =>
    e.produk.reduce((jml, p) => jml + Number(p[kolom] || 0), 0);
  const info = document.getElementById("eo-info");
  info.innerHTML = "";
  info.append(
    buatSpek("Periode", formatPeriode(e.periode)),
    buatSpek("Dikirim pada", formatTanggal(e.dikirim_pada)),
    buatSpek("Total estimasi", total("qty_marketing")),
    buatSpek("Total rakit minggu depan", total("rakit_minggu_depan")),
  );

  tampilkanTabelEstimasi();
}

function tampilkanTabelEstimasi() {
  const tbody = document.getElementById("eo-tabel");
  tbody.innerHTML = "";

  if (eoAktif.produk.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 8;
    td.className = "kosong";
    td.textContent = "Estimasi ini tidak berisi produk.";
    return;
  }

  eoAktif.produk.forEach((p) => {
    const tr = tbody.insertRow();
    const ditolak = p.status_ppic === "ditolak";

    // Sorot baris kalau angka PPIC berbeda dari estimasi marketing
    if (Number(p.rakit_minggu_depan) !== Number(p.qty_marketing))
      tr.classList.add("beda");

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
    await bukaEstimasi(eoAktif.id); // muat ulang supaya angka & progres terbaru
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
document
  .getElementById("eo-kembali")
  .addEventListener("click", kembaliKeDaftarEstimasi);
muatEstimasi();
