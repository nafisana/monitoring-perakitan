// Tab Monitoring: kebutuhan + stok per item untuk satu estimasi brand ini
// (BRAND_ID, formatPeriode, angka ada di perakitan-brand.js)
const URL_MONITORING = "/api/monitoring";
const URL_ESTIMASI_MON = "/api/form-estimasi"; // samakan dengan tab-estimasi.js

let dataMonitoring = [];

const monEstimasi = document.getElementById("mon-estimasi");
const monCari = document.getElementById("mon-cari");
const monKurang = document.getElementById("mon-kurang");

// ========== 1. DAFTAR ESTIMASI BRAND INI ==========
async function muatPilihanMonitoring() {
  try {
    const semua = await API.get(URL_ESTIMASI_MON);
    const milikBrand = semua
      .filter((e) => e.status === "dikirim" && e.brand_id === BRAND_ID)
      .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));

    monEstimasi.innerHTML = "";
    if (milikBrand.length === 0) {
      monEstimasi.add(new Option("Belum ada estimasi dikirim", ""));
    }
    milikBrand.forEach((e) =>
      monEstimasi.add(
        new Option(`${formatPeriode(e.periode)} · ${e.no_order}`, e.id),
      ),
    );
    muatMonitoring();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 2. AMBIL DATA MONITORING ==========
async function muatMonitoring() {
  await stokSedangDisimpan.catch(() => {});
  dataMonitoring = [];
  if (monEstimasi.value) {
    try {
      dataMonitoring = await API.get(`${URL_MONITORING}/${monEstimasi.value}`);
    } catch (err) {
      tampilkanPesan("pesan", err.message, "error");
    }
  }
  tampilkanMonitoring();
}

// ========== 3. TAMPILKAN TABEL ==========
function tampilkanMonitoring() {
  const kata = monCari.value.trim().toUpperCase();
  const hasil = dataMonitoring.filter(
    (m) =>
      `${m.kode_item} ${m.nama_item || ""}`.toUpperCase().includes(kata) &&
      (!monKurang.checked || m.stok_akhir < 0),
  );

  document.getElementById("mon-jumlah").textContent = `${hasil.length} item`;

  const tbody = document.getElementById("mon-tabel");
  tbody.innerHTML = "";

  if (hasil.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 6;
    td.className = "kosong";
    td.textContent = monEstimasi.value
      ? "Item tidak ditemukan"
      : "Pilih estimasi yang sudah dikirim";
    return;
  }

  hasil.forEach((m) => {
    const tr = tbody.insertRow();
    if (m.stok_akhir < 0) tr.classList.add("kurang");

    const tdKode = buatSel(m.kode_item);
    tdKode.className = "kode-item";

    const tdAkhir = buatSel(angka(m.stok_akhir));
    if (m.stok_akhir < 0) tdAkhir.className = "minus";

    tr.append(
      tdKode,
      buatSel(m.nama_item || "-"),
      buatSel(angka(m.keb_eo)),
      buatSel(angka(m.keb_minggu_ini)),
      buatSel(angka(m.stok_pcs)),
      tdAkhir,
    );
  });
}

// ========== PASANG EVENT ==========
monEstimasi.addEventListener("change", muatMonitoring);
monCari.addEventListener("input", tampilkanMonitoring);
monKurang.addEventListener("change", tampilkanMonitoring);
// Saat tab Monitoring dibuka, muat ulang (supaya stok yang baru diisi ikut terbaca)
document
  .querySelector('.tab[data-tab="monitoring"]')
  .addEventListener("click", muatMonitoring);
muatPilihanMonitoring();
