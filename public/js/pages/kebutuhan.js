// Halaman Kebutuhan: kebutuhan item dari satu estimasi yang sudah dikirim
const URL_ESTIMASI = "/api/form-estimasi";
const URL_KEBUTUHAN = "/api/kebutuhan";
const URL_BRAND = "/api/brand";

let semuaEstimasi = []; // hanya yang sudah dikirim
let dataKebutuhan = []; // hasil /api/kebutuhan/:id

const pilihBrand = document.getElementById("pilih-brand");
const pilihEstimasi = document.getElementById("pilih-estimasi");
const inputCari = document.getElementById("cari-item");

// ========== FUNGSI BANTU ==========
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

// ========== 1. AMBIL DAFTAR ESTIMASI ==========
async function muatEstimasi() {
  try {
    const [semua, semuaBrand] = await Promise.all([
      API.get(URL_ESTIMASI),
      API.get(URL_BRAND),
    ]);
    pilihBrand.innerHTML = "";
    pilihBrand.add(new Option("Semua brand", ""));
    semuaBrand.forEach((b) => pilihBrand.add(new Option(b.nama_brand, b.id)));

    semuaEstimasi = semua
      .filter((e) => e.status === "dikirim")
      .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));
    isiPilihanEstimasi();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Isi dropdown estimasi sesuai brand yang dipilih (terbaru di atas)
function isiPilihanEstimasi() {
  const brandId = pilihBrand.value;
  const hasil = semuaEstimasi.filter(
    (e) => !brandId || e.brand_id === Number(brandId),
  );

  pilihEstimasi.innerHTML = "";
  if (hasil.length === 0) {
    pilihEstimasi.add(new Option("Tidak ada estimasi dikirim", ""));
  }
  hasil.forEach((e) =>
    pilihEstimasi.add(
      new Option(
        `${e.nama_brand} · ${formatPeriode(e.periode)} · ${e.no_order}`,
        e.id,
      ),
    ),
  );
  muatKebutuhan();
}

// ========== 2. AMBIL KEBUTUHAN SATU ESTIMASI ==========
async function muatKebutuhan() {
  dataKebutuhan = [];
  if (pilihEstimasi.value) {
    try {
      dataKebutuhan = await API.get(`${URL_KEBUTUHAN}/${pilihEstimasi.value}`);
    } catch (err) {
      tampilkanPesan("pesan", err.message, "error");
    }
  }
  tampilkanKebutuhan();
}

// ========== 3. TAMPILKAN TABEL ==========
function tampilkanKebutuhan() {
  const kata = inputCari.value.trim().toUpperCase();
  const hasil = dataKebutuhan.filter((k) =>
    `${k.kode_item} ${k.nama_item || ""}`.toUpperCase().includes(kata),
  );

  const totalEo = hasil.reduce((j, k) => j + k.keb_eo, 0);
  const totalIni = hasil.reduce((j, k) => j + k.keb_minggu_ini, 0);

  // Kotak info
  const e = semuaEstimasi.find((x) => x.id === Number(pilihEstimasi.value));
  const info = document.getElementById("info-kebutuhan");
  info.innerHTML = "";
  info.append(
    buatSpek("Estimasi", e ? e.no_order : "-"),
    buatSpek("Periode", e ? formatPeriode(e.periode) : "-"),
  );

  document.getElementById("jumlah-item").textContent = `${hasil.length} item`;

  // Isi tabel
  const tbody = document.getElementById("tabel-kebutuhan");
  const tfoot = document.getElementById("total-kebutuhan");
  tbody.innerHTML = "";
  tfoot.innerHTML = "";

  if (hasil.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 4;
    td.className = "kosong";
    td.textContent = pilihEstimasi.value
      ? "Item tidak ditemukan"
      : "Pilih estimasi yang sudah dikirim";
    return;
  }

  hasil.forEach((k) => {
    const tr = tbody.insertRow();
    const tdKode = buatSel(k.kode_item);
    tdKode.className = "kode-item";
    tr.append(
      tdKode,
      buatSel(k.nama_item || "-"),
      buatSel(angka(k.keb_eo)),
      buatSel(angka(k.keb_minggu_ini)),
    );
  });
}

// ========== PASANG EVENT ==========
pilihBrand.addEventListener("change", isiPilihanEstimasi);
pilihEstimasi.addEventListener("change", muatKebutuhan);
inputCari.addEventListener("input", tampilkanKebutuhan);
muatEstimasi();
