// Tab Kekurangan Casing: stok saat ini − kebutuhan minggu ini − kebutuhan EO
// (BRAND_ID ada di perakitan-brand.js)
const URL_KEKURANGAN = "/api/monitoring";
const URL_ESTIMASI_KC = "/api/form-estimasi"; // samakan dengan tab-estimasi.js

let dataKekurangan = [];
let estimasiKC = []; // estimasi dikirim milik brand ini

const kcTahunPilih = document.getElementById("kc-tahun");
const kcEstimasi = document.getElementById("kc-estimasi");
const kcCari = document.getElementById("kc-cari");
const kcKurang = document.getElementById("kc-kurang");

// periode "2026-11-30", selesai "2026-12-05"
//   -> "30 Nov – 5 Des 2026" (tahun = true) atau "30 Nov – 5 Des" (tahun = false)
function kcFormatPeriode(mulai, selesai, tahun = true) {
  if (!mulai) return "-";
  const a = new Date(String(mulai).slice(0, 10) + "T00:00:00");
  const b = selesai ? new Date(String(selesai).slice(0, 10) + "T00:00:00") : a;
  const bln = (d) => d.toLocaleDateString("id-ID", { month: "short" });
  const awal =
    a.getMonth() === b.getMonth()
      ? `${a.getDate()}`
      : `${a.getDate()} ${bln(a)}`;
  const akhir =
    `${b.getDate()} ${bln(b)}` + (tahun ? ` ${b.getFullYear()}` : "");
  return `${awal} – ${akhir}`;
}

// tahun estimasi diambil dari tanggal mulai periode
function kcTahun(e) {
  return String(e.periode).slice(0, 4);
}

// Angka tanpa titik ribuan: 1218, -350
function kcAngka(n) {
  return String(Math.round(Number(n) || 0));
}

// ========== 1. DAFTAR ESTIMASI BRAND INI ==========
async function muatPilihanKekurangan() {
  try {
    const semua = await API.get(URL_ESTIMASI_KC);
    estimasiKC = semua
      .filter((e) => e.status === "dikirim" && e.brand_id === BRAND_ID)
      .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));

    // Isi pilihan tahun (terbaru di atas)
    const daftarTahun = [...new Set(estimasiKC.map(kcTahun))];
    kcTahunPilih.innerHTML = "";
    if (daftarTahun.length === 0) {
      kcTahunPilih.add(new Option("-", ""));
    }
    daftarTahun.forEach((t) => kcTahunPilih.add(new Option(t, t)));

    isiPilihanEstimasi();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Isi dropdown estimasi sesuai tahun yang dipilih
function isiPilihanEstimasi() {
  const tahun = kcTahunPilih.value;
  const daftar = estimasiKC.filter((e) => kcTahun(e) === tahun);

  kcEstimasi.innerHTML = "";
  if (daftar.length === 0) {
    kcEstimasi.add(new Option("Belum ada estimasi dikirim", ""));
  }
  daftar.forEach((e) =>
    kcEstimasi.add(
      new Option(
        `${kcFormatPeriode(e.periode, e.periode_selesai, false)} · ${e.no_order}`,
        e.id,
      ),
    ),
  );
  muatKekurangan();
}

// ========== 2. AMBIL DATA ==========
async function muatKekurangan() {
  dataKekurangan = [];
  if (kcEstimasi.value) {
    try {
      dataKekurangan = await API.get(`${URL_KEKURANGAN}/${kcEstimasi.value}`);
    } catch (err) {
      tampilkanPesan("pesan", err.message, "error");
    }
  }
  tampilkanKekurangan();
}

// ========== 3. TAMPILKAN TABEL ==========
function tampilkanKekurangan() {
  const kata = kcCari.value.trim().toUpperCase();
  const hasil = dataKekurangan.filter(
    (m) =>
      `${m.kode_item} ${m.nama_item || ""}`.toUpperCase().includes(kata) &&
      (!kcKurang.checked || m.kekurangan < 0),
  );

  const tbody = document.getElementById("kc-tabel");
  tbody.innerHTML = "";

  if (hasil.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 6;
    td.className = "kosong";
    td.textContent = kcEstimasi.value
      ? "Item tidak ditemukan"
      : "Pilih estimasi yang sudah dikirim";
    return;
  }

  hasil.forEach((m) => {
    const tr = tbody.insertRow();
    if (m.kekurangan < 0) tr.classList.add("kurang");

    const tdKode = buatSel(m.kode_item);
    tdKode.className = "kode-item";

    const tdKurang = buatSel(kcAngka(m.kekurangan));
    tdKurang.className = m.kekurangan < 0 ? "tebal minus" : "tebal";

    tr.append(
      tdKode,
      buatSel(m.nama_item || "-"),
      buatSel(kcAngka(m.stok_pcs)),
      buatSel(kcAngka(m.sisa_keb_minggu_ini)),
      buatSel(kcAngka(m.keb_eo)),
      tdKurang,
    );
  });
}

// ========== PASANG EVENT ==========
kcTahunPilih.addEventListener("change", isiPilihanEstimasi);
kcEstimasi.addEventListener("change", muatKekurangan);
kcCari.addEventListener("input", tampilkanKekurangan);
kcKurang.addEventListener("change", tampilkanKekurangan);
// Saat tab dibuka, muat ulang supaya stok terbaru ikut terhitung
document
  .querySelector('.tab[data-tab="kekurangan"]')
  .addEventListener("click", muatKekurangan);
muatPilihanKekurangan();
