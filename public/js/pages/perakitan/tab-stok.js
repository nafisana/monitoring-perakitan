// Tab Stok: stok sekarang per item untuk brand ini (tidak per minggu)
// (BRAND_ID, angka ada di perakitan-brand.js)
const URL_STOK = "/api/stok";

let dataStok = [];
let stokSedangDisimpan = Promise.resolve();

const stokCari = document.getElementById("stok-cari");

// ========== 1. AMBIL STOK ==========
async function muatStok() {
  try {
    dataStok = await API.get(`${URL_STOK}?brand_id=${BRAND_ID}`);
  } catch (err) {
    dataStok = [];
    tampilkanPesan("pesan", err.message, "error");
  }
  tampilkanStok();
}

// Buat kotak angka (dipakai untuk stok packing dan stok ecer)
function buatInputStok(nilai) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.className = "input-stok";
  input.value = nilai;
  return input;
}

// ========== 2. TAMPILKAN TABEL ==========
function tampilkanStok() {
  const kata = stokCari.value.trim().toUpperCase();
  const hasil = dataStok.filter((s) =>
    `${s.kode_item} ${s.nama_item || ""}`.toUpperCase().includes(kata),
  );

  document.getElementById("stok-jumlah").textContent = `${hasil.length} item`;

  const tbody = document.getElementById("stok-tabel");
  tbody.innerHTML = "";

  if (hasil.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 6;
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

    // Kotak stok packing (ktg/box/kardus)
    const inputPacking = buatInputStok(s.stok_packing);
    const tdPacking = document.createElement("td");
    tdPacking.appendChild(inputPacking);

    // Kotak stok ecer (pcs lepas)
    const inputEcer = buatInputStok(s.stok_ecer);
    const tdEcer = document.createElement("td");
    tdEcer.appendChild(inputEcer);

    const tdPcs = buatSel(angka(s.stok_pcs));

    // Simpan saat angka diubah (Enter atau pindah kotak)
    [inputPacking, inputEcer].forEach((input) => {
      input.addEventListener("change", () =>
        simpanStok(s, inputPacking, inputEcer, input, tdPcs),
      );
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
      });
    });

    tr.append(
      tdKode,
      buatSel(s.nama_item || "-"),
      buatSel(angka(s.isi_packing)),
      tdPacking,
      tdEcer,
      tdPcs,
    );
  });
}

// ========== 3. SIMPAN SATU BARIS ==========
// inputDiubah = kotak yang barusan diubah (yang diberi warna hijau/merah)
async function simpanStok(s, inputPacking, inputEcer, inputDiubah, tdPcs) {
  const packing = Number(inputPacking.value) || 0;
  const ecer = Number(inputEcer.value) || 0;
  inputDiubah.classList.remove("tersimpan", "gagal");
  try {
    stokSedangDisimpan = API.put(URL_STOK, {
      brand_id: BRAND_ID,
      item_id: s.item_id,
      stok_packing: packing,
      stok_ecer: ecer,
    });
    await stokSedangDisimpan;

    s.stok_packing = packing;
    s.stok_ecer = ecer;
    // total pcs = packing x isi packing + ecer
    s.stok_pcs = packing * (s.isi_packing || 0) + ecer;
    tdPcs.textContent = angka(s.stok_pcs);
    inputDiubah.classList.add("tersimpan");
  } catch (err) {
    inputDiubah.classList.add("gagal");
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
stokCari.addEventListener("input", tampilkanStok);
muatStok();

document
  .querySelector('.tab[data-tab="stok"]')
  .addEventListener("click", muatStok);
