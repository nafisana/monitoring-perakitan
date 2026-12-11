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
    td.colSpan = 5;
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

    // Kotak isi stok packing
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.className = "input-stok";
    input.value = s.stok_packing;
    const tdInput = document.createElement("td");
    tdInput.appendChild(input);

    const tdPcs = buatSel(angka(s.stok_pcs));

    // Simpan saat angka diubah (Enter atau pindah kotak)
    input.addEventListener("change", () => simpanStok(s, input, tdPcs));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") input.blur();
    });

    tr.append(
      tdKode,
      buatSel(s.nama_item || "-"),
      buatSel(angka(s.isi_packing)),
      tdInput,
      tdPcs,
    );
  });
}

// ========== 3. SIMPAN SATU BARIS ==========
// ========== 3. SIMPAN SATU BARIS ==========
async function simpanStok(s, input, tdPcs) {
  const nilai = Number(input.value) || 0;
  input.classList.remove("tersimpan", "gagal");
  try {
    stokSedangDisimpan = API.put(URL_STOK, {
      brand_id: BRAND_ID,
      item_id: s.item_id,
      stok_packing: nilai,
    });
    await stokSedangDisimpan;

    s.stok_packing = nilai;
    s.stok_pcs = nilai * s.isi_packing;
    tdPcs.textContent = angka(s.stok_pcs);
    input.classList.add("tersimpan");
  } catch (err) {
    input.classList.add("gagal");
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
stokCari.addEventListener("input", tampilkanStok);
muatStok();

document
  .querySelector('.tab[data-tab="stok"]')
  .addEventListener("click", muatStok);
