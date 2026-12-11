// Halaman Perakitan per brand: judul brand + pindah tab
// Brand diambil dari alamat halaman, contoh: perakitan-brand.html?brand=1
const BRAND_ID = Number(new URLSearchParams(location.search).get("brand"));
let BRAND = null; // data brand yang sedang dibuka

// ========== FUNGSI BANTU (dipakai semua tab) ==========
// Tanggal apa pun -> tanggal Senin di minggu itu ("YYYY-MM-DD")
function keSenin(teks) {
  const t = new Date(teks + "T00:00:00");
  const hari = t.getDay(); // 0 = Minggu, 1 = Senin, ... 6 = Sabtu
  const mundur = hari === 0 ? 6 : hari - 1;
  t.setDate(t.getDate() - mundur);
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${bulan}-${tgl}`;
}

// Hari ini dalam bentuk "YYYY-MM-DD"
function hariIni() {
  const t = new Date();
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

// 12500 -> "12.500"
function angka(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

// ========== 1. JUDUL BRAND ==========
async function muatBrand() {
  try {
    const semuaBrand = await API.get("/api/brand");
    BRAND = semuaBrand.find((b) => b.id === BRAND_ID);
    if (!BRAND) {
      tampilkanPesan("pesan", "Brand tidak ditemukan", "error");
      return;
    }
    document.getElementById("judul-brand").textContent = BRAND.nama_brand;
    document.title = `Perakitan · ${BRAND.nama_brand}`;
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 2. PINDAH TAB ==========
// Tab yang dibuka diingat di alamat (#stok), jadi tetap sama saat reload
function bukaTab(nama) {
  document
    .querySelectorAll(".tab")
    .forEach((t) => t.classList.toggle("aktif", t.dataset.tab === nama));
  document
    .querySelectorAll(".isi-tab")
    .forEach((s) => s.classList.toggle("aktif", s.id === `tab-${nama}`));
  history.replaceState(null, "", `#${nama}`);
}

document
  .querySelectorAll(".tab")
  .forEach((t) => t.addEventListener("click", () => bukaTab(t.dataset.tab)));

bukaTab(location.hash.slice(1) || "estimasi");
muatBrand();
