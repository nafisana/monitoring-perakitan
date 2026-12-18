// Tab Stok Casing: stok saat ini (lihat saja) + halaman Input SO
// (BRAND_ID, angka, hariIni, keSenin ada di perakitan-brand.js; tambahHari di tab-keluar-masuk.js)
const URL_STOK = "/api/stok";
const URL_STOK_SO = "/api/stok/so";

let dataStok = [];
let soTerakhir = null; // "YYYY-MM-DD" atau null
let dataSO = [];
let soDiubah = new Set(); // item_id yang angkanya diubah tapi belum disimpan

const stokCari = document.getElementById("stok-cari");
// Tanggal input SO bisa dipilih (biasanya Selasa, kadang Rabu), dalam minggu berjalan.
// Yang disimpan = sehari sebelum tanggal input: semua transaksi s/d hari itu
// sudah termasuk di angka SO, transaksi mulai hari input tetap dihitung.
const soTanggal = document.getElementById("so-tanggal");
const tanggalPotong = () =>
  soTanggal.value ? tambahHari(soTanggal.value, -1) : null;
const soCari = document.getElementById("so-cari");

// "2026-12-14" -> "14 Des 2026"
function formatTanggal(teks) {
  if (!teks) return "-";
  return new Date(teks + "T00:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const cocokCari = (r, kata) =>
  `${r.kode_item} ${r.nama_item || ""}`.toUpperCase().includes(kata);

// ========== 1. STOK SAAT INI ==========
async function muatStok() {
  try {
    const hasil = await API.get(`${URL_STOK}?brand_id=${BRAND_ID}`);
    dataStok = hasil.items;
    soTerakhir = hasil.tanggal_so_terakhir;
  } catch (err) {
    dataStok = [];
    tampilkanPesan("pesan", err.message, "error");
  }
  tampilkanStok();
}

function tampilkanStok() {
  // Tanggal SO terakhir ditulis di bawah judul kolom Stok casing (hari input SO)
  document.getElementById("stok-th-so").textContent = soTerakhir
    ? `(SO ${formatTanggal(tambahHari(soTerakhir, 1))}, pcs)`
    : "(pcs)";

  const kata = stokCari.value.trim().toUpperCase();
  const hasil = dataStok.filter((s) => cocokCari(s, kata));

  const tbody = document.getElementById("stok-tabel");
  tbody.innerHTML = "";

  if (hasil.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 7;
    td.className = "kosong";
    td.textContent = dataStok.length
      ? "Item tidak ditemukan"
      : "Belum ada item. Pastikan produk brand ini sudah punya komposisi.";
    return;
  }

  hasil.forEach((s) => {
    const tr = tbody.insertRow();
    const tdKode = buatSel(s.kode_item);
    tdKode.className = "kode-item";
    const tdStok = buatSel(angka(s.stok_pcs));
    tdStok.className = s.stok_pcs < 0 ? "tebal minus" : "tebal";

    tr.append(
      tdKode,
      buatSel(s.nama_item || "-"),
      buatSel(angka(s.isi_packing)),
      buatSel(angka(s.so_pcs)),
      buatSel(angka(s.terima)),
      buatSel(angka(s.pakai)),
      tdStok,
    );
  });
}

// ========== 2. HALAMAN INPUT SO ==========
function tampilkanBagian(bagianSO) {
  document.getElementById("stok-lihat").hidden = bagianSO;
  document.getElementById("stok-so").hidden = !bagianSO;
}

function bukaInputSO() {
  // Pilihan tanggal: Senin–Sabtu minggu ini, usulan awal Selasa
  const senin = keSenin(hariIni());
  soTanggal.min = senin;
  soTanggal.max = tambahHari(senin, 5);
  soTanggal.value = tambahHari(senin, 1);
  soCari.value = "";
  tampilkanBagian(true);
  muatFormSO();
}

async function muatFormSO() {
  dataSO = [];
  soDiubah = new Set();
  tandaiBelumDisimpan();
  if (soTanggal.value) {
    try {
      dataSO = await API.get(
        `${URL_STOK_SO}?brand_id=${BRAND_ID}&tanggal=${tanggalPotong()}`,
      );
    } catch (err) {
      tampilkanPesan("pesan", err.message, "error");
    }
  }
  tampilkanFormSO();
}

function buatInputSO(nilai, kolom) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.className = "input-so";
  input.dataset.kolom = kolom; // "box" atau "ecer"
  input.value = nilai ?? "";
  return input;
}

function tampilkanFormSO() {
  const tbody = document.getElementById("so-tabel");
  tbody.innerHTML = "";

  dataSO.forEach((r) => {
    const tr = tbody.insertRow();
    const tdKode = buatSel(r.kode_item);
    tdKode.className = "kode-item";

    const inputBox = buatInputSO(r.so_packing, "box");
    const inputEcer = buatInputSO(r.so_ecer, "ecer");
    const awalBox = r.so_packing;
    const awalEcer = r.so_ecer;
    const catat = () => {
      r.so_packing = inputBox.value === "" ? null : Number(inputBox.value);
      r.so_ecer = inputEcer.value === "" ? null : Number(inputEcer.value);
      const berubah = r.so_packing !== awalBox || r.so_ecer !== awalEcer;
      if (berubah) soDiubah.add(r.item_id);
      else soDiubah.delete(r.item_id);
      tr.classList.toggle("diubah", berubah);
      tandaiBelumDisimpan();
    };
    inputBox.addEventListener("input", catat);
    inputEcer.addEventListener("input", catat);

    const tdBox = document.createElement("td");
    tdBox.appendChild(inputBox);
    const tdEcer = document.createElement("td");
    tdEcer.appendChild(inputEcer);

    tr.append(
      tdKode,
      buatSel(r.nama_item || "-"),
      buatSel(angka(r.isi_packing)),
      tdBox,
      tdEcer,
    );
  });
  saringFormSO();
}

// Penanda "belum disimpan" di samping kedua tombol Simpan SO
function tandaiBelumDisimpan() {
  const n = soDiubah.size;
  document.querySelectorAll(".so-belum").forEach((el) => {
    el.hidden = n === 0;
    el.textContent = `${n} item belum disimpan`;
  });
}

// Tanya dulu sebelum meninggalkan halaman Input SO kalau ada yang belum disimpan
async function bolehTinggalkanSO() {
  if (soDiubah.size === 0) return true;
  return konfirmasi(
    `${soDiubah.size} item belum disimpan. Tinggalkan tanpa menyimpan?`,
  );
}

// Pencarian hanya menyembunyikan baris; angka yang sudah diisi tetap ikut disimpan
function saringFormSO() {
  const kata = soCari.value.trim().toUpperCase();
  document.querySelectorAll("#so-tabel tr").forEach((tr, i) => {
    tr.hidden = !cocokCari(dataSO[i], kata);
  });
}

// Enter = pindah ke kotak di bawahnya (kolom yang sama)
document.getElementById("so-tabel").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || !e.target.classList.contains("input-so")) return;
  e.preventDefault();
  const kolom = e.target.dataset.kolom;
  let tr = e.target.closest("tr").nextElementSibling;
  while (tr && tr.hidden) tr = tr.nextElementSibling;
  if (tr) tr.querySelector(`input[data-kolom="${kolom}"]`).focus();
});

async function simpanSO() {
  if (!soTanggal.value) {
    tampilkanPesan("pesan", "Tanggal input SO wajib diisi", "error");
    return;
  }
  // SO baru menggantikan SO lama sepenuhnya: item yang kosong disimpan 0
  const kosong = dataSO.filter(
    (r) => r.so_packing === null && r.so_ecer === null,
  ).length;
  if (
    kosong > 0 &&
    !(await konfirmasi(
      `${kosong} item belum diisi dan akan disimpan sebagai 0. Simpan?`,
    ))
  )
    return;
  const baris = dataSO.map((r) => ({
    item_id: r.item_id,
    so_packing: r.so_packing || 0,
    so_ecer: r.so_ecer || 0,
  }));

  try {
    await API.put(URL_STOK_SO, {
      brand_id: BRAND_ID,
      tanggal_so: tanggalPotong(),
      baris,
    });
    soDiubah = new Set();
    tandaiBelumDisimpan();
    tampilkanPesan("pesan", "SO disimpan");
    tampilkanBagian(false);
    muatStok();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
stokCari.addEventListener("input", tampilkanStok);
soCari.addEventListener("input", saringFormSO);
soTanggal.addEventListener("change", async () => {
  if (await bolehTinggalkanSO()) muatFormSO();
});
document.getElementById("stok-input-so").addEventListener("click", bukaInputSO);
document.getElementById("so-kembali").addEventListener("click", async () => {
  if (!(await bolehTinggalkanSO())) return;
  soDiubah = new Set();
  tandaiBelumDisimpan();
  tampilkanBagian(false);
});
// Tombol Simpan SO ada dua (atas dan bawah)
document
  .querySelectorAll(".so-simpan")
  .forEach((b) => b.addEventListener("click", simpanSO));

// Pindah tab saat ada SO belum disimpan: tanya dulu
document.querySelectorAll(".tab").forEach((t) =>
  t.addEventListener(
    "click",
    async (e) => {
      if (soDiubah.size === 0 || t.dataset.tab === "stok") return;
      e.stopImmediatePropagation(); // tahan dulu perpindahan tab
      if (await bolehTinggalkanSO()) {
        soDiubah = new Set();
        tandaiBelumDisimpan();
        t.click(); // lanjutkan pindah tab
      }
    },
    true,
  ),
);

// Menutup / memuat ulang halaman saat ada SO belum disimpan: peringatan browser
window.addEventListener("beforeunload", (e) => {
  if (soDiubah.size > 0) e.preventDefault();
});
document
  .querySelector('.tab[data-tab="stok"]')
  .addEventListener("click", muatStok);
muatStok();
