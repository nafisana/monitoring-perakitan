// Tab Keluar Masuk Casing: input penerimaan / penggunaan per hari per shift
// (BRAND_ID, hariIni, keSenin ada di perakitan-brand.js)
const URL_KM_ITEM = "/api/stok"; // daftar item brand diambil dari sini
const URL_KM_MUTASI = "/api/stok/mutasi";
const KM_SHIFT = ["P", "S", "M"];
const KM_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const KM_HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

let kmSenin = keSenin(hariIni()); // Senin minggu yang sedang dibuka
let kmJenis = "terima"; // "terima" atau "pakai"
let kmItem = []; // item brand ini
let kmNilai = {}; // isi sel dari server: kunci "itemId|tanggal|shift" -> qty
let kmDiubah = {}; // sel yang diubah tapi belum disimpan

const kmCari = document.getElementById("km-cari");

// ========== FUNGSI BANTU (tambahHari juga dipakai tab-stok.js) ==========
// "2026-12-14" + 2 hari -> "2026-12-16"
function tambahHari(teks, n) {
  const t = new Date(teks + "T00:00:00");
  t.setDate(t.getDate() + n);
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${bulan}-${tgl}`;
}

// 6 tanggal Senin–Sabtu minggu yang dibuka
function tanggalMinggu() {
  return KM_HARI.map((_, i) => tambahHari(kmSenin, i));
}

// "2026-12-14" -> "14–19 Des 2026" (Senin–Sabtu)
function kmFormatPeriode(senin) {
  const akhir = new Date(tambahHari(senin, 5) + "T00:00:00").toLocaleDateString(
    "id-ID",
    { day: "numeric", month: "short", year: "numeric" },
  );
  return `${Number(senin.slice(8, 10))}–${akhir}`;
}

const kunciSel = (itemId, tanggal, shift) => `${itemId}|${tanggal}|${shift}`;

function adaPerubahan() {
  return Object.keys(kmDiubah).length > 0;
}

// Tanda jelas sedang mengisi Penerimaan atau Penggunaan:
// warna tombol aktif + kepala tabel berbeda (lihat tab-keluar-masuk.css)
function tandaiJenis() {
  const tab = document.getElementById("tab-keluar-masuk");
  tab.classList.toggle("km-mode-terima", kmJenis === "terima");
  tab.classList.toggle("km-mode-pakai", kmJenis === "pakai");
}

// Enter = pindah ke kotak di bawahnya (kolom yang sama), seperti Excel
function pindahKeBawah(input) {
  const td = input.closest("td");
  let tr = td.parentElement.nextElementSibling;
  while (tr && tr.style.display === "none") tr = tr.nextElementSibling;
  const bawah = tr && tr.cells[td.cellIndex]?.querySelector("input");
  if (bawah) {
    bawah.focus();
    bawah.select();
  }
}

// ========== 1. AMBIL DATA ==========
async function muatKeluarMasuk() {
  const tanggal = tanggalMinggu();
  document.getElementById("km-periode").textContent = kmFormatPeriode(kmSenin);
  tandaiJenis();
  try {
    const [stok, mutasi] = await Promise.all([
      API.get(`${URL_KM_ITEM}?brand_id=${BRAND_ID}`),
      API.get(
        `${URL_KM_MUTASI}?brand_id=${BRAND_ID}&jenis=${kmJenis}` +
          `&dari=${tanggal[0]}&sampai=${tanggal[5]}`,
      ),
    ]);
    kmItem = stok.items;
    kmNilai = {};
    mutasi.forEach((m) => {
      kmNilai[kunciSel(m.item_id, m.tanggal, m.shift)] = m.qty;
    });
    kmDiubah = {};
  } catch (err) {
    kmItem = [];
    tampilkanPesan("pesan", err.message, "error");
  }
  tampilkanKeluarMasuk();
}

// ========== 2. TAMPILKAN TABEL ==========
function tampilkanKeluarMasuk() {
  const tanggal = tanggalMinggu();
  const namaJenis = kmJenis === "terima" ? "Penerimaan" : "Penggunaan";

  // --- Kepala tabel: 2 baris (hari, lalu shift) ---
  const thead = document.getElementById("km-kepala");
  thead.innerHTML = "";
  const baris1 = thead.insertRow();
  const baris2 = thead.insertRow();
  ["Kode item", "Nama item"].forEach((teks, i) => {
    const th = document.createElement("th");
    th.rowSpan = 2;
    th.textContent = teks;
    th.className = i === 0 ? "km-kode" : "km-nama";
    baris1.appendChild(th);
  });
  tanggal.forEach((tgl, i) => {
    const th = document.createElement("th");
    th.colSpan = 3;
    th.className = "km-hari awal-hari";
    th.textContent = `${Number(tgl.slice(8, 10))} ${KM_BULAN[Number(tgl.slice(5, 7)) - 1]}`;
    baris1.appendChild(th);
    KM_SHIFT.forEach((s, j) => {
      const thShift = document.createElement("th");
      thShift.className = j === 0 ? "km-shift awal-hari" : "km-shift";
      thShift.textContent = s;
      baris2.appendChild(thShift);
    });
  });
  const thTotal = document.createElement("th");
  thTotal.rowSpan = 2;
  thTotal.className = "km-total awal-hari";
  thTotal.innerHTML = `Total ${namaJenis.toLowerCase()}<span class="sub-th">(pcs)</span>`;
  baris1.appendChild(thTotal);

  // --- Isi tabel ---
  const kata = kmCari.value.trim().toUpperCase();
  const hasil = kmItem.filter((it) =>
    `${it.kode_item} ${it.nama_item || ""}`.toUpperCase().includes(kata),
  );

  const tbody = document.getElementById("km-tabel");
  tbody.innerHTML = "";

  if (hasil.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 2 + tanggal.length * 3 + 1;
    td.className = "kosong";
    td.textContent = kmItem.length
      ? "Item tidak ditemukan"
      : "Belum ada item. Pastikan produk brand ini sudah punya komposisi.";
    return;
  }

  hasil.forEach((it) => {
    const tr = tbody.insertRow();
    const tdKode = buatSel(it.kode_item);
    tdKode.className = "kode-item km-kode";
    const tdNama = buatSel(it.nama_item || "-");
    tdNama.className = "km-nama";
    tdNama.title = it.nama_item || ""; // nama panjang terlihat saat kursor diarahkan
    tr.append(tdKode, tdNama);

    const tdTotal = document.createElement("td");
    tdTotal.className = "km-total awal-hari";

    const hitungTotal = () => {
      let total = 0;
      tanggal.forEach((tgl) =>
        KM_SHIFT.forEach((s) => {
          const k = kunciSel(it.item_id, tgl, s);
          total += Number(k in kmDiubah ? kmDiubah[k] : kmNilai[k]) || 0;
        }),
      );
      tdTotal.textContent = String(total); // tanpa titik ribuan
    };

    tanggal.forEach((tgl) =>
      KM_SHIFT.forEach((s, j) => {
        const k = kunciSel(it.item_id, tgl, s);
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.className = "input-km";
        const nilai = k in kmDiubah ? kmDiubah[k] : kmNilai[k];
        input.value = nilai ? nilai : "";
        if (k in kmDiubah) input.classList.add("diubah");

        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            pindahKeBawah(input);
          }
        });

        input.addEventListener("input", () => {
          const lama = Number(kmNilai[k]) || 0;
          const baru = Number(input.value) || 0;
          if (baru === lama) {
            delete kmDiubah[k];
            input.classList.remove("diubah");
          } else {
            kmDiubah[k] = baru;
            input.classList.add("diubah");
          }
          hitungTotal();
        });

        const td = document.createElement("td");
        td.className = j === 0 ? "km-sel awal-hari" : "km-sel";
        td.appendChild(input);
        tr.appendChild(td);
      }),
    );

    hitungTotal();
    tr.appendChild(tdTotal);
  });
}

// ========== 3. SIMPAN ==========
async function simpanKeluarMasuk() {
  if (!adaPerubahan()) {
    tampilkanPesan("pesan", "Tidak ada perubahan untuk disimpan", "error");
    return;
  }
  const baris = Object.entries(kmDiubah).map(([k, qty]) => {
    const [item_id, tanggal, shift] = k.split("|");
    return { item_id: Number(item_id), tanggal, shift, qty };
  });
  try {
    await API.put(URL_KM_MUTASI, { brand_id: BRAND_ID, jenis: kmJenis, baris });
    tampilkanPesan("pesan", "Data disimpan");
    await muatKeluarMasuk();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Sebelum pindah minggu / jenis: tanya dulu kalau ada yang belum disimpan
async function bolehPindah() {
  if (!adaPerubahan()) return true;
  return konfirmasi(
    "Ada angka yang belum disimpan. Tinggalkan tanpa menyimpan?",
  );
}

// ========== PASANG EVENT ==========
document
  .getElementById("km-minggu-lalu")
  .addEventListener("click", async () => {
    if (!(await bolehPindah())) return;
    kmSenin = tambahHari(kmSenin, -7);
    muatKeluarMasuk();
  });
document
  .getElementById("km-minggu-depan")
  .addEventListener("click", async () => {
    if (!(await bolehPindah())) return;
    kmSenin = tambahHari(kmSenin, 7);
    muatKeluarMasuk();
  });
document.querySelectorAll(".km-jenis button").forEach((btn) =>
  btn.addEventListener("click", async () => {
    if (btn.dataset.jenis === kmJenis) return;
    if (!(await bolehPindah())) return;
    kmJenis = btn.dataset.jenis;
    document
      .querySelectorAll(".km-jenis button")
      .forEach((b) => b.classList.toggle("aktif", b === btn));
    muatKeluarMasuk();
  }),
);
kmCari.addEventListener("input", tampilkanKeluarMasuk);
document
  .getElementById("km-simpan")
  .addEventListener("click", simpanKeluarMasuk);
muatKeluarMasuk();
