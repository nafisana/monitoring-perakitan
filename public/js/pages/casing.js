// Halaman Casing & Item
const URL_CASING = "/api/casing";
const URL_ITEM = "/api/items";
const URL_WARNA = "/api/warna";

let semuaCasing = [];
let semuaItem = [];
let semuaWarna = [];
let casingDiubah = null; // null = tambah casing, berisi id = ubah casing
let casingDipilih = null; // casing yang sedang ditambah warnanya
let warnaTerpilih = []; // warna yang dipilih saat tambah casing
let warnaItemDipilih = null; // warna yang dipilih saat tambah warna ke casing

const modalCasing = document.getElementById("modal-casing");
const modalItem = document.getElementById("modal-item");
const inputCari = document.getElementById("cari-casing");

// Pasangan id input di HTML <-> nama kolom di database
const KOLOM_CASING = {
  "no-seri": "no_seri",
  "nama-casing": "nama_casing",
  "jenis-resin": "jenis_resin",
  tonage: "tonage",
  ct: "ct",
  cv: "cv",
  "berat-shoot": "berat_shoot",
  "berat-pcs": "berat_pcs",
  sablon: "sablon_cat_uv",
};

// ========== 1. AMBIL DATA ==========
async function muatData() {
  try {
    [semuaCasing, semuaItem, semuaWarna] = await Promise.all([
      API.get(URL_CASING),
      API.get(URL_ITEM),
      API.get(URL_WARNA),
    ]);
    // Urutkan kartu casing sesuai abjad nama casing
    semuaCasing.sort((a, b) => a.nama_casing.localeCompare(b.nama_casing));
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Item milik satu casing, diurutkan abjad nama item
function itemDariCasing(casingId) {
  return semuaItem
    .filter((i) => i.casing_id === casingId)
    .sort((a, b) => a.nama_item.localeCompare(b.nama_item));
}

// ========== 2. TAMPILKAN DAFTAR ==========
// Satu casing = satu kartu: kepala, spesifikasi, tabel item
function tampilkanDaftar() {
  const kataCari = inputCari.value.trim().toUpperCase();

  const hasil = semuaCasing.filter((c) => {
    const isiItem = itemDariCasing(c.id)
      .map((i) => `${i.kode_item} ${i.warna}`)
      .join(" ");
    const teks = `${c.no_seri || ""} ${c.nama_casing} ${isiItem}`.toUpperCase();
    return teks.includes(kataCari);
  });

  document.getElementById("jumlah-casing").textContent =
    `${semuaCasing.length} casing`;
  const wadah = document.getElementById("daftar-casing");
  wadah.innerHTML = "";

  if (hasil.length === 0) {
    wadah.innerHTML = '<p class="kosong">Casing tidak ditemukan</p>';
    return;
  }

  hasil.forEach((c) => wadah.appendChild(buatKartuCasing(c)));
}

// Isi satu kotak spesifikasi: label kecil di atas, nilai di bawah
function buatSpek(label, nilai, satuan = "") {
  const kotak = document.createElement("div");
  kotak.className = "spek-kotak";
  const l = document.createElement("span");
  l.className = "spek-label";
  l.textContent = label;
  const n = document.createElement("span");
  n.className = "spek-nilai";
  n.textContent = nilai === null || nilai === "" ? "-" : `${nilai}${satuan}`;
  kotak.append(l, n);
  return kotak;
}

function angka(nilai) {
  return nilai === null || nilai === undefined ? null : Number(nilai);
}

function buatKartuCasing(c) {
  const kartu = document.createElement("div");
  kartu.className = "kartu-data";

  // --- Kepala: no seri + nama, tombol ---
  const kepala = document.createElement("div");
  kepala.className = "kepala-kartu";

  const judul = document.createElement("div");
  const seri = document.createElement("div");
  seri.className = "subjudul-kartu";
  seri.textContent = c.no_seri ? `No seri ${c.no_seri}` : "Tanpa no seri";
  const nama = document.createElement("div");
  nama.className = "judul-kartu";
  nama.textContent = c.nama_casing;
  judul.append(seri, nama);

  const aksi = document.createElement("div");
  aksi.className = "aksi-kartu";
  aksi.appendChild(buatTombol("Ubah", () => bukaModalCasing(c)));
  aksi.appendChild(buatTombol("Hapus", () => hapusCasing(c), "tolak"));

  kepala.append(judul, aksi);

  // --- Spesifikasi ---
  const spek = document.createElement("div");
  spek.className = "spek-grid";
  spek.append(
    buatSpek("Jenis resin", c.jenis_resin),
    buatSpek("Tonage", c.tonage),
    buatSpek("CT", angka(c.ct)),
    buatSpek("CV", c.cv),
    buatSpek("Berat shoot", angka(c.berat_shoot), " g"),
    buatSpek("Berat pcs", angka(c.berat_pcs), " g"),
    buatSpek("Sablon / cat / UV", c.sablon_cat_uv),
  );

  // --- Tabel item ---
  const items = itemDariCasing(c.id);
  const bagianItem = document.createElement("div");
  bagianItem.className = "bagian-item";

  const kepalaItem = document.createElement("div");
  kepalaItem.className = "kepala-item";
  const judulItem = document.createElement("span");
  judulItem.textContent = `Item (${items.length} warna)`;
  kepalaItem.append(
    judulItem,
    buatTombol("+ Warna", () => bukaModalItem(c)),
  );
  bagianItem.appendChild(kepalaItem);

  if (items.length > 0) {
    const tabel = document.createElement("table");
    tabel.className = "tabel-item";
    const thead = tabel.createTHead().insertRow();
    ["Kode item", "Warna", "Nama item", "Isi packing", ""].forEach((t) => {
      const th = document.createElement("th");
      th.textContent = t;
      thead.appendChild(th);
    });
    const tbody = tabel.createTBody();
    items.forEach((item) => {
      const tr = tbody.insertRow();
      const tdKode = buatSel(item.kode_item);
      tdKode.className = "kode-item";
      tr.appendChild(tdKode);

      const tdWarna = document.createElement("td");
      tdWarna.append(item.warna);
      const kode = document.createElement("span");
      kode.className = "kode";
      kode.textContent = item.kode_warna;
      tdWarna.appendChild(kode);
      tr.appendChild(tdWarna);

      tr.appendChild(buatSel(item.nama_item));
      const tdIsi = buatSel(item.isi_packing ?? "-");
      tr.appendChild(tdIsi);

      const tdAksi = document.createElement("td");
      tdAksi.className = "aksi-item";
      tdAksi.appendChild(
        buatTombol("Hapus", () => hapusItem(item), "tolak kecil"),
      );
      tr.appendChild(tdAksi);
    });
    bagianItem.appendChild(tabel);
  } else {
    const kosong = document.createElement("p");
    kosong.className = "kosong";
    kosong.textContent = "Belum ada item. Klik + Warna.";
    bagianItem.appendChild(kosong);
  }

  kartu.append(kepala, spek, bagianItem);
  return kartu;
}

// ========== 3. POP UP CASING (tambah / ubah) ==========
function bukaModalCasing(c = null) {
  casingDiubah = c ? c.id : null;
  document.getElementById("judul-modal-casing").textContent = c
    ? "Ubah Casing"
    : "Tambah Casing Baru";

  // Isi semua input casing
  for (const [idInput, kolom] of Object.entries(KOLOM_CASING)) {
    const nilai = c ? c[kolom] : "";
    document.getElementById(idInput).value = nilai ?? "";
  }

  // Bagian warna + isi packing hanya untuk casing baru
  document.getElementById("bagian-item").style.display = c ? "none" : "block";
  if (!c) {
    document.getElementById("isi-packing").value = "";
    document.getElementById("cari-pilih-warna").value = "";
    warnaTerpilih = [];
    tampilkanHasilWarna();
    tampilkanWarnaTerpilih();
  }

  modalCasing.showModal();
}

function ambilDataCasing() {
  const data = {};
  for (const [idInput, kolom] of Object.entries(KOLOM_CASING)) {
    data[kolom] = document.getElementById(idInput).value.trim().toUpperCase();
  }
  return data;
}

async function simpanCasing(event) {
  event.preventDefault();
  const data = ambilDataCasing();

  try {
    if (casingDiubah) {
      await API.put(`${URL_CASING}/${casingDiubah}`, data);
      modalCasing.close();
      tampilkanPesan("pesan", "Casing berhasil diubah");
    } else {
      data.warna_ids = warnaTerpilih.map((w) => w.id);
      data.isi_packing = document.getElementById("isi-packing").value || null;

      if (data.warna_ids.length === 0) {
        tampilkanPesan("pesan", "Pilih minimal satu warna", "error");
        return;
      }
      await API.post(`${URL_ITEM}/casing-baru`, data);
      modalCasing.close();
      tampilkanPesan(
        "pesan",
        `Casing dan ${data.warna_ids.length} item berhasil disimpan`,
      );
    }
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 3b. PEMILIH WARNA (cari + klik) ==========
// Hasil pencarian: hanya muncul saat mengetik, maksimal 8 warna
function tampilkanHasilWarna() {
  const kata = document
    .getElementById("cari-pilih-warna")
    .value.trim()
    .toUpperCase();
  const wadah = document.getElementById("hasil-warna");
  wadah.innerHTML = "";
  if (!kata) return;

  const idTerpilih = warnaTerpilih.map((w) => w.id);
  const hasil = semuaWarna
    .filter((w) => !idTerpilih.includes(w.id))
    .filter((w) => w.warna.includes(kata) || w.kode_warna.includes(kata))
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Warna tidak ditemukan</div>';
    return;
  }

  hasil.forEach((w) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    baris.append(w.warna);
    const kode = document.createElement("span");
    kode.className = "kode";
    kode.textContent = w.kode_warna;
    baris.appendChild(kode);
    baris.addEventListener("click", () => pilihWarna(w));
    wadah.appendChild(baris);
  });
}

function pilihWarna(w) {
  warnaTerpilih.push(w);
  const input = document.getElementById("cari-pilih-warna");
  input.value = "";
  input.focus();
  tampilkanHasilWarna();
  tampilkanWarnaTerpilih();
}

function batalPilihWarna(w) {
  warnaTerpilih = warnaTerpilih.filter((x) => x.id !== w.id);
  tampilkanWarnaTerpilih();
}

// Chip warna yang sudah dipilih, klik x untuk membatalkan
function tampilkanWarnaTerpilih() {
  const wadah = document.getElementById("warna-terpilih");
  wadah.innerHTML = "";
  if (warnaTerpilih.length === 0) {
    wadah.innerHTML =
      '<span class="hasil-kosong">Belum ada warna dipilih</span>';
    return;
  }
  warnaTerpilih.forEach((w) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.append(`${w.warna} (${w.kode_warna})`);
    chip.appendChild(buatTombol("×", () => batalPilihWarna(w)));
    wadah.appendChild(chip);
  });
}

// ========== 4. POP UP TAMBAH WARNA KE CASING ==========
function bukaModalItem(c) {
  casingDipilih = c;
  warnaItemDipilih = null;
  document.getElementById("judul-modal-item").textContent =
    `Tambah Warna: ${c.nama_casing}`;
  document.getElementById("cari-warna-item").value = "";
  document.getElementById("hasil-warna-item").innerHTML = "";
  document.getElementById("warna-item-dipilih").textContent = "-";
  document.getElementById("pratinjau-kode").textContent = "-";

  // Isi packing ikut item lain di casing yang sama
  const itemLain = itemDariCasing(c.id)[0];
  document.getElementById("isi-packing-item").value = itemLain
    ? (itemLain.isi_packing ?? "")
    : "";

  modalItem.showModal();
  document.getElementById("cari-warna-item").focus();
}

// Hasil pencarian warna: hanya warna yang belum dipakai casing ini
function tampilkanHasilWarnaItem() {
  const kata = document
    .getElementById("cari-warna-item")
    .value.trim()
    .toUpperCase();
  const wadah = document.getElementById("hasil-warna-item");
  wadah.innerHTML = "";
  if (!kata) return;

  const sudahAda = itemDariCasing(casingDipilih.id).map((i) => i.warna_id);
  const hasil = semuaWarna
    .filter((w) => !sudahAda.includes(w.id))
    .filter((w) => w.warna.includes(kata) || w.kode_warna.includes(kata))
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Warna tidak ditemukan</div>';
    return;
  }

  hasil.forEach((w) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    baris.append(w.warna);
    const kode = document.createElement("span");
    kode.className = "kode";
    kode.textContent = w.kode_warna;
    baris.appendChild(kode);
    baris.addEventListener("click", () => pilihWarnaItem(w));
    wadah.appendChild(baris);
  });
}

function pilihWarnaItem(w) {
  warnaItemDipilih = w;
  document.getElementById("warna-item-dipilih").textContent =
    `${w.warna} (${w.kode_warna})`;
  document.getElementById("cari-warna-item").value = "";
  document.getElementById("hasil-warna-item").innerHTML = "";
  pratinjauKode();
}

// Tampilkan calon kode item sebelum disimpan
async function pratinjauKode() {
  const teks = document.getElementById("pratinjau-kode");
  if (!warnaItemDipilih) {
    teks.textContent = "-";
    return;
  }
  try {
    const hasil = await API.post(`${URL_ITEM}/preview`, {
      casing_id: casingDipilih.id,
      warna_id: warnaItemDipilih.id,
    });
    teks.textContent = hasil.kode_item;
  } catch (err) {
    teks.textContent = "-";
  }
}

async function simpanItem(event) {
  event.preventDefault();
  if (!warnaItemDipilih) {
    tampilkanPesan("pesan", "Pilih warna dulu", "error");
    return;
  }
  try {
    await API.post(URL_ITEM, {
      casing_id: casingDipilih.id,
      warna_id: warnaItemDipilih.id,
      isi_packing: document.getElementById("isi-packing-item").value || null,
    });
    modalItem.close();
    tampilkanPesan("pesan", "Warna berhasil ditambahkan");
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 5. HAPUS ==========
async function hapusItem(item) {
  if (!(await konfirmasi(`Hapus item ${item.kode_item}?`))) return;
  try {
    await API.hapus(`${URL_ITEM}/${item.id}`);
    tampilkanPesan("pesan", "Item berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

async function hapusCasing(c) {
  const jumlahItem = itemDariCasing(c.id).length;
  if (jumlahItem > 0) {
    tampilkanPesan(
      "pesan",
      `Casing ini masih punya ${jumlahItem} item. Hapus dulu item-itemnya di tabel bawah, baru hapus casing.`,
      "error",
    );
    return;
  }
  if (!(await konfirmasi(`Hapus casing "${c.nama_casing}"?`))) return;
  try {
    await API.hapus(`${URL_CASING}/${c.id}`);
    tampilkanPesan("pesan", "Casing berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== PASANG EVENT ==========
document
  .getElementById("tombol-tambah")
  .addEventListener("click", () => bukaModalCasing());
document.getElementById("form-casing").addEventListener("submit", simpanCasing);
document.getElementById("form-item").addEventListener("submit", simpanItem);
document
  .querySelectorAll(".tombol-batal")
  .forEach((btn) =>
    btn.addEventListener("click", () => btn.closest("dialog").close()),
  );
inputCari.addEventListener("input", tampilkanDaftar);

// Kotak cari warna di pop up tambah casing
document
  .getElementById("cari-pilih-warna")
  .addEventListener("input", tampilkanHasilWarna);
// Enter di kotak cari warna = pilih hasil pertama (bukan menyimpan form)
document.getElementById("cari-pilih-warna").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const pertama = document.querySelector("#hasil-warna .hasil-baris");
  if (pertama) pertama.click();
});

// Kotak cari warna di pop up tambah warna ke casing
document
  .getElementById("cari-warna-item")
  .addEventListener("input", tampilkanHasilWarnaItem);
document.getElementById("cari-warna-item").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const pertama = document.querySelector("#hasil-warna-item .hasil-baris");
  if (pertama) pertama.click();
});
muatData();
