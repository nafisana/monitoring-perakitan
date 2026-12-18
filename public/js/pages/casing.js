// Halaman Casing & Item
const URL_CASING = "/api/casing";
const URL_ITEM = "/api/items";
const URL_WARNA = "/api/warna";
const URL_BRAND = "/api/brand";

let semuaCasing = [];
let semuaItem = [];
let semuaWarna = [];
let semuaBrand = [];
let casingBrand = []; // pasangan { casing_id, brand_id } dari komposisi produk
let casingDiubah = null; // null = tambah casing, berisi id = ubah casing
let casingDipilih = null; // casing yang sedang ditambah warnanya
let warnaTerpilih = []; // warna yang dipilih saat tambah casing
let warnaItemDipilih = null; // warna yang dipilih saat tambah warna ke casing

const modalCasing = document.getElementById("modal-casing");
const modalItem = document.getElementById("modal-item");
const inputCari = document.getElementById("cari-casing");
const filterBrand = document.getElementById("filter-brand");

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
    [semuaCasing, semuaItem, semuaWarna, semuaBrand, casingBrand] =
      await Promise.all([
        API.get(URL_CASING),
        API.get(URL_ITEM),
        API.get(URL_WARNA),
        API.get(URL_BRAND),
        API.get(`${URL_ITEM}/casing-brand`),
      ]);
    // Urutkan kartu casing sesuai abjad nama casing
    semuaCasing.sort((a, b) => a.nama_casing.localeCompare(b.nama_casing));
    isiPilihanBrand();
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Isi dropdown filter brand (pilihan lama tetap dipertahankan)
function isiPilihanBrand() {
  const pilihanLama = filterBrand.value;
  filterBrand.innerHTML = "";
  filterBrand.add(new Option("Semua brand", ""));
  semuaBrand.forEach((b) => filterBrand.add(new Option(b.nama_brand, b.id)));
  filterBrand.value = pilihanLama;
}

// Apakah casing ini dipakai di produk milik brand tersebut?
// (casing dipakai bersama antar brand, jadi dilihat dari komposisi produk)
function casingDipakaiBrand(casingId, brandId) {
  return casingBrand.some(
    (x) => x.casing_id === casingId && x.brand_id === Number(brandId),
  );
}

// Item milik satu casing, diurutkan abjad nama item
function itemDariCasing(casingId) {
  return semuaItem
    .filter((i) => i.casing_id === casingId)
    .sort((a, b) => a.nama_item.localeCompare(b.nama_item));
}

// Isi packing casing = isi packing item pertamanya (semua warna sama)
function isiPackingCasing(casingId) {
  const item = itemDariCasing(casingId)[0];
  return item ? (item.isi_packing ?? "") : "";
}

// Kode masterbatch item diambil dari data warna (kalau belum ikut dari /api/items)
function kodeMasterbatch(item) {
  if (item.kode_masterbatch) return item.kode_masterbatch;
  const w = semuaWarna.find((x) => x.id === item.warna_id);
  return (w && w.kode_masterbatch) || "-";
}

// ========== 2. TAMPILKAN DAFTAR ==========
// Satu casing = satu kartu: kepala, spesifikasi, tabel item
function tampilkanDaftar() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const brandId = filterBrand.value;

  const hasil = semuaCasing.filter((c) => {
    if (brandId && !casingDipakaiBrand(c.id, brandId)) return false;
    const isiItem = itemDariCasing(c.id)
      .map((i) => `${i.kode_item} ${i.warna} ${kodeMasterbatch(i)}`)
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

  // Tombol "⋯" berisi menu Ubah / Hapus casing
  const aksi = document.createElement("div");
  aksi.className = "aksi-kartu";
  aksi.appendChild(buatMenuCasing(c));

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
    buatTombol("+ Warna", () => bukaModalItem(c), "tombol-garis"),
  );
  bagianItem.appendChild(kepalaItem);

  if (items.length > 0) {
    const tabel = document.createElement("table");
    tabel.className = "tabel-item tabel-item-casing";
    const thead = tabel.createTHead().insertRow();
    [
      "Kode item",
      "Warna",
      "Kode warna",
      "Kode masterbatch",
      "Nama item",
      "Isi packing",
      "",
    ].forEach((t) => {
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

      // Warna, kode warna, kode masterbatch: teks biasa (tanpa label biru)
      tr.appendChild(buatSel(item.warna));
      tr.appendChild(buatSel(item.kode_warna));
      tr.appendChild(buatSel(kodeMasterbatch(item)));

      tr.appendChild(buatSel(item.nama_item));
      tr.appendChild(buatSel(item.isi_packing ?? "-"));

      const tdAksi = document.createElement("td");
      tdAksi.className = "aksi-item";
      // Ikon tempat sampah = hapus item
      // (isi packing diubah lewat menu "⋯" > Ubah casing)
      tdAksi.append(
        buatTombolIkon(
          IKON_HAPUS,
          `Hapus item ${item.kode_item}`,
          () => hapusItem(item),
          "ikon-hapus",
        ),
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

// Ikon kecil (SVG) untuk tombol di baris item
const IKON_HAPUS =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

// Tombol berisi ikon saja; keterangan muncul saat kursor diarahkan
function buatTombolIkon(ikon, keterangan, saatDiklik, kelas = "") {
  const tombol = document.createElement("button");
  tombol.type = "button";
  tombol.className = `tombol-ikon ${kelas}`.trim();
  tombol.innerHTML = ikon;
  tombol.title = keterangan;
  tombol.setAttribute("aria-label", keterangan);
  tombol.addEventListener("click", saatDiklik);
  return tombol;
}

// Menu "⋯" di kanan atas kartu: Ubah casing / Hapus casing
function buatMenuCasing(c) {
  const wadah = document.createElement("div");
  wadah.className = "menu-kartu";

  const tombol = buatTombol(
    "⋯",
    (e) => {
      e.stopPropagation();
      const sedangTerbuka = !daftar.hidden;
      tutupSemuaMenu();
      daftar.hidden = sedangTerbuka;
    },
    "tombol-menu",
  );
  tombol.title = "Pilihan";

  const daftar = document.createElement("div");
  daftar.className = "daftar-menu";
  daftar.hidden = true;
  daftar.append(
    buatTombol("Ubah casing", () => {
      tutupSemuaMenu();
      bukaModalCasing(c);
    }),
    buatTombol(
      "Hapus casing",
      () => {
        tutupSemuaMenu();
        hapusCasing(c);
      },
      "menu-bahaya",
    ),
  );

  wadah.append(tombol, daftar);
  return wadah;
}

// Tutup semua menu "⋯" yang sedang terbuka
function tutupSemuaMenu() {
  document
    .querySelectorAll(".daftar-menu")
    .forEach((menu) => (menu.hidden = true));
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

  // Isi packing: saat ubah, ambil dari item casing ini
  document.getElementById("isi-packing").value = c
    ? isiPackingCasing(c.id)
    : "";

  // Bagian pilih warna hanya untuk casing baru
  document.getElementById("bagian-item").style.display = c ? "none" : "block";
  if (!c) {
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
  const isiPacking = document.getElementById("isi-packing").value || null;

  try {
    if (casingDiubah) {
      await API.put(`${URL_CASING}/${casingDiubah}`, data);
      // Isi packing berlaku untuk SEMUA item (warna) di casing ini
      await API.put(`${URL_ITEM}/casing/${casingDiubah}/isi-packing`, {
        isi_packing: isiPacking,
      });
      modalCasing.close();
      tampilkanPesan("pesan", "Casing berhasil diubah");
    } else {
      data.warna_ids = warnaTerpilih.map((w) => w.id);
      data.isi_packing = isiPacking;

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

// ========== 3b. PEMILIH WARNA (cari + klik, boleh lebih dari satu) ==========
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
    .filter((w) =>
      `${w.warna} ${w.kode_warna} ${w.kode_masterbatch || ""}`
        .toUpperCase()
        .includes(kata),
    )
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Warna tidak ditemukan</div>';
    return;
  }

  // Satu baris: nama warna, lalu kode warna + kode masterbatch abu-abu
  hasil.forEach((w) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    const nama = document.createElement("span");
    nama.textContent = w.warna;
    const info = document.createElement("span");
    info.className = "hasil-info";
    info.textContent = w.kode_masterbatch
      ? `${w.kode_warna} · ${w.kode_masterbatch}`
      : w.kode_warna;
    baris.append(nama, info);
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

// Satu sel teks untuk daftar warna terpilih
function buatTeks(teks, kelas) {
  const span = document.createElement("span");
  span.className = kelas;
  span.textContent = teks;
  return span;
}

// Daftar warna yang sudah dipilih: nama, kode warna, kode masterbatch, ×
// Kalau belum ada yang dipilih, daftar disembunyikan
function tampilkanWarnaTerpilih() {
  const wadah = document.getElementById("warna-terpilih");
  wadah.innerHTML = "";
  wadah.hidden = warnaTerpilih.length === 0;
  if (warnaTerpilih.length === 0) return;

  // Baris judul kolom
  const judul = document.createElement("div");
  judul.className = "baris-warna-pilih judul";
  judul.append(
    buatTeks("Warna", ""),
    buatTeks("Kode warna", ""),
    buatTeks("Kode masterbatch", ""),
    buatTeks("", ""),
  );
  wadah.appendChild(judul);

  warnaTerpilih.forEach((w) => {
    const baris = document.createElement("div");
    baris.className = "baris-warna-pilih";
    const tombolHapus = buatTombol("×", () => batalPilihWarna(w));
    tombolHapus.title = `Batal pilih ${w.warna}`;
    baris.append(
      buatTeks(w.warna, "nama-warna"),
      buatTeks(w.kode_warna, "kode-teks"),
      buatTeks(w.kode_masterbatch || "-", "kode-teks"),
      tombolHapus,
    );
    wadah.appendChild(baris);
  });
}

// ========== 4. POP UP TAMBAH WARNA KE CASING ==========
const inputCariWarnaItem = document.getElementById("cari-warna-item");
const kotakWarnaDipilih = document.getElementById("warna-item-dipilih");
const inputKodeItem = document.getElementById("pratinjau-kode");

// Teks satu warna: "ORANGE RC · OR · TMO-1309-1061"
function teksWarna(w) {
  const bagian = [w.warna, w.kode_warna];
  if (w.kode_masterbatch) bagian.push(w.kode_masterbatch);
  return bagian.join(" · ");
}

function bukaModalItem(c) {
  casingDipilih = c;
  document.getElementById("subjudul-modal-item").textContent = c.no_seri
    ? `${c.nama_casing} · No seri ${c.no_seri}`
    : c.nama_casing;
  gantiWarnaItem(); // kosongkan pilihan warna

  modalItem.showModal();
  inputCariWarnaItem.focus();
}

// Hasil pencarian warna: hanya warna yang belum dipakai casing ini
function tampilkanHasilWarnaItem() {
  const kata = inputCariWarnaItem.value.trim().toUpperCase();
  const wadah = document.getElementById("hasil-warna-item");
  wadah.innerHTML = "";
  if (!kata) return;

  const sudahAda = itemDariCasing(casingDipilih.id).map((i) => i.warna_id);
  const hasil = semuaWarna
    .filter((w) => !sudahAda.includes(w.id))
    .filter((w) =>
      `${w.warna} ${w.kode_warna} ${w.kode_masterbatch || ""}`
        .toUpperCase()
        .includes(kata),
    )
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Warna tidak ditemukan</div>';
    return;
  }

  // Satu baris: nama warna, lalu kode warna + kode masterbatch abu-abu
  hasil.forEach((w) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    const nama = document.createElement("span");
    nama.textContent = w.warna;
    const info = document.createElement("span");
    info.className = "hasil-info";
    info.textContent = w.kode_masterbatch
      ? `${w.kode_warna} · ${w.kode_masterbatch}`
      : w.kode_warna;
    baris.append(nama, info);
    baris.addEventListener("click", () => pilihWarnaItem(w));
    wadah.appendChild(baris);
  });
}

// Setelah memilih: kotak cari diganti warna terpilih
function pilihWarnaItem(w) {
  warnaItemDipilih = w;
  document.getElementById("teks-warna-dipilih").textContent = teksWarna(w);
  document.getElementById("hasil-warna-item").innerHTML = "";
  inputCariWarnaItem.value = "";
  inputCariWarnaItem.hidden = true;
  kotakWarnaDipilih.hidden = false;
  pratinjauKode();
}

// Klik × = batal pilih, kembali ke kotak cari
function gantiWarnaItem() {
  warnaItemDipilih = null;
  inputCariWarnaItem.value = "";
  inputCariWarnaItem.hidden = false;
  kotakWarnaDipilih.hidden = true;
  document.getElementById("hasil-warna-item").innerHTML = "";
  inputKodeItem.value = "-";
}

// Tampilkan calon kode item sebelum disimpan
async function pratinjauKode() {
  if (!warnaItemDipilih) {
    inputKodeItem.value = "-";
    return;
  }
  try {
    const hasil = await API.post(`${URL_ITEM}/preview`, {
      casing_id: casingDipilih.id,
      warna_id: warnaItemDipilih.id,
    });
    inputKodeItem.value = hasil.kode_item;
  } catch (err) {
    inputKodeItem.value = "-";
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
      // Isi packing otomatis sama dengan warna lain di casing ini
      isi_packing: isiPackingCasing(casingDipilih.id) || null,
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

// ========== 6. ENTER PINDAH KOLOM ==========
// Enter di satu kolom = pindah ke kolom berikutnya yang tampil.
// Di kolom terakhir, Enter = simpan form.
// idDikecualikan: kolom yang punya aturan Enter sendiri (misal kotak cari warna)
function enterPindahKolom(form, idDikecualikan = []) {
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
    if (idDikecualikan.includes(e.target.id)) return;
    e.preventDefault();

    // Semua kolom yang sedang tampil dan bisa diisi, urut dari atas
    const kolom = [...form.querySelectorAll("input")].filter(
      (el) => el.offsetParent !== null && !el.readOnly && !el.disabled,
    );
    const berikutnya = kolom[kolom.indexOf(e.target) + 1];

    if (berikutnya) {
      berikutnya.focus();
      berikutnya.select();
    } else {
      form.requestSubmit();
    }
  });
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
filterBrand.addEventListener("change", tampilkanDaftar);
// Klik di luar menu "⋯" = tutup menu
document.addEventListener("click", tutupSemuaMenu);

// Kotak cari warna di pop up tambah casing
document
  .getElementById("cari-pilih-warna")
  .addEventListener("input", tampilkanHasilWarna);
// Enter di kotak cari warna = pilih hasil pertama (bukan menyimpan form)
// Kalau kotak cari kosong (selesai memilih warna) = simpan casing
document.getElementById("cari-pilih-warna").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const pertama = document.querySelector("#hasil-warna .hasil-baris");
  if (pertama) pertama.click();
  else if (!e.target.value.trim()) e.target.form.requestSubmit();
});

// Enter di pop up casing = pindah ke kolom berikutnya,
// baru menyimpan kalau sudah di kolom terakhir
enterPindahKolom(document.getElementById("form-casing"), ["cari-pilih-warna"]);

// Kotak cari warna di pop up tambah warna ke casing
inputCariWarnaItem.addEventListener("input", tampilkanHasilWarnaItem);
document.getElementById("ganti-warna-item").addEventListener("click", () => {
  gantiWarnaItem();
  inputCariWarnaItem.focus();
});
inputCariWarnaItem.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const pertama = document.querySelector("#hasil-warna-item .hasil-baris");
  if (pertama) pertama.click();
});
muatData();
