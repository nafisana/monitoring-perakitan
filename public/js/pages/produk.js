// Halaman Produk + Komposisi
const URL_PRODUK = "/api/produk";
const URL_KOMPOSISI = "/api/komposisi";
const URL_BRAND = "/api/brand";
const URL_ITEM = "/api/items";

let semuaProduk = [];
let semuaBrand = [];
let semuaItem = [];
let komposisiPerProduk = {}; // { produk_id: [baris komposisi] }

let produkDiubah = null; // null = tambah, berisi produk = ubah
let barisKomposisi = []; // isi daftar casing di pop up
let komposisiAwal = []; // komposisi sebelum diubah (untuk dibandingkan)

const modal = document.getElementById("modal-produk");
const inputCari = document.getElementById("cari-produk");
const filterBrand = document.getElementById("filter-brand");

// ========== 1. AMBIL DATA ==========
async function muatData() {
  try {
    [semuaProduk, semuaBrand, semuaItem] = await Promise.all([
      API.get(URL_PRODUK),
      API.get(URL_BRAND),
      API.get(URL_ITEM),
    ]);

    // Ambil komposisi setiap produk
    const daftarKomposisi = await Promise.all(
      semuaProduk.map((p) => API.get(`${URL_KOMPOSISI}/produk/${p.id}`)),
    );
    komposisiPerProduk = {};
    semuaProduk.forEach(
      (p, i) => (komposisiPerProduk[p.id] = daftarKomposisi[i]),
    );

    isiPilihanBrand();
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Isi dropdown brand (filter di atas + isian di pop up)
function isiPilihanBrand() {
  const pilihanLama = filterBrand.value;
  filterBrand.innerHTML = "";
  filterBrand.add(new Option("Semua brand", ""));
  semuaBrand.forEach((b) => filterBrand.add(new Option(b.nama_brand, b.id)));
  filterBrand.value = pilihanLama;

  const selectBrand = document.getElementById("brand");
  selectBrand.innerHTML = "";
  selectBrand.add(new Option("Pilih brand", ""));
  semuaBrand.forEach((b) => selectBrand.add(new Option(b.nama_brand, b.id)));
}

// ========== 2. TAMPILKAN DAFTAR ==========
function tampilkanDaftar() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const brandId = filterBrand.value;

  const hasil = semuaProduk.filter((p) => {
    if (brandId && p.brand_id !== Number(brandId)) return false;
    const kodeItem = (komposisiPerProduk[p.id] || [])
      .map((k) => `${k.kode_item} ${k.nama_item}`)
      .join(" ");
    const teks =
      `${p.kode_produk || ""} ${p.nama_produk} ${kodeItem}`.toUpperCase();
    return teks.includes(kataCari);
  });

  document.getElementById("jumlah-produk").textContent =
    `${semuaProduk.length} produk`;
  const wadah = document.getElementById("daftar-produk");
  wadah.innerHTML = "";

  if (hasil.length === 0) {
    wadah.innerHTML = '<p class="kosong">Produk tidak ditemukan</p>';
    return;
  }
  hasil.forEach((p) => wadah.appendChild(buatKartuProduk(p)));
}

function buatSpek(label, nilai) {
  const kotak = document.createElement("div");
  kotak.className = "spek-kotak";
  const l = document.createElement("span");
  l.className = "spek-label";
  l.textContent = label;
  const n = document.createElement("span");
  n.className = "spek-nilai";
  n.textContent =
    nilai === null || nilai === undefined || nilai === "" ? "-" : nilai;
  kotak.append(l, n);
  return kotak;
}

function buatKartuProduk(p) {
  const komposisi = komposisiPerProduk[p.id] || [];
  const kartu = document.createElement("div");
  kartu.className = "kartu-data";

  // --- Kepala ---
  const kepala = document.createElement("div");
  kepala.className = "kepala-kartu";
  const judul = document.createElement("div");
  const sub = document.createElement("div");
  sub.className = "subjudul-kartu";
  sub.textContent = p.kode_produk || "Tanpa kode produk";
  const nama = document.createElement("div");
  nama.className = "judul-kartu";
  nama.textContent = p.nama_produk;
  judul.append(sub, nama);

  const aksi = document.createElement("div");
  aksi.className = "aksi-kartu";
  aksi.appendChild(buatTombol("Ubah", () => bukaModal(p)));
  aksi.appendChild(buatTombol("Hapus", () => hapusProduk(p), "tolak"));
  kepala.append(judul, aksi);

  // --- Info ---
  const spek = document.createElement("div");
  spek.className = "spek-grid";
  spek.append(
    buatSpek("Brand", p.nama_brand),
    buatSpek("Isi karton", p.isi_karton),
    buatSpek("Jumlah item", komposisi.length),
  );

  // --- Tabel komposisi ---
  const bagian = document.createElement("div");
  bagian.className = "bagian-item";
  const kepalaItem = document.createElement("div");
  kepalaItem.className = "kepala-item";
  kepalaItem.textContent = "Komposisi";
  bagian.appendChild(kepalaItem);

  if (komposisi.length === 0) {
    const kosong = document.createElement("p");
    kosong.className = "kosong";
    kosong.textContent = "Belum ada komposisi. Klik Ubah untuk menambahkan.";
    bagian.appendChild(kosong);
  } else {
    const tabel = document.createElement("table");
    tabel.className = "tabel-item";
    const thead = tabel.createTHead().insertRow();
    ["Kode item", "Nama item", "Qty / karton"].forEach((t) => {
      const th = document.createElement("th");
      th.textContent = t;
      thead.appendChild(th);
    });
    const tbody = tabel.createTBody();
    komposisi.forEach((k) => {
      const tr = tbody.insertRow();
      const tdKode = buatSel(k.kode_item);
      tdKode.className = "kode-item";
      tr.append(tdKode, buatSel(k.nama_item), buatSel(k.qty_per_karton));
    });
    bagian.appendChild(tabel);
  }

  kartu.append(kepala, spek, bagian);
  return kartu;
}

// ========== 3. POP UP PRODUK ==========
function bukaModal(p = null) {
  produkDiubah = p;
  document.getElementById("judul-modal").textContent = p
    ? "Ubah Produk"
    : "Tambah Produk Baru";
  document.getElementById("brand").value = p ? p.brand_id : filterBrand.value;
  document.getElementById("kode-produk").value = p ? p.kode_produk || "" : "";
  document.getElementById("nama-produk").value = p ? p.nama_produk : "";
  document.getElementById("isi-karton").value = p ? (p.isi_karton ?? "") : "";
  document.getElementById("cari-item").value = "";

  // Salin komposisi lama ke daftar di pop up
  komposisiAwal = p ? komposisiPerProduk[p.id] || [] : [];
  barisKomposisi = komposisiAwal.map((k) => ({ ...k }));

  tampilkanHasilItem();
  tampilkanDaftarKomposisi();
  modal.showModal();
}

// --- Pencarian item (hasil melayang di bawah kotak cari) ---
function tampilkanHasilItem() {
  const kata = document.getElementById("cari-item").value.trim().toUpperCase();
  const wadah = document.getElementById("hasil-item");
  wadah.innerHTML = "";
  if (!kata) return;

  const sudahAda = barisKomposisi.map((b) => b.item_id);
  const hasil = semuaItem
    .filter((i) => !sudahAda.includes(i.id))
    .filter((i) => `${i.kode_item} ${i.nama_item}`.toUpperCase().includes(kata))
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Item tidak ditemukan</div>';
    return;
  }
  hasil.forEach((i) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    const kode = document.createElement("strong");
    kode.textContent = i.kode_item;
    const nama = document.createElement("span");
    nama.textContent = i.nama_item;
    baris.append(kode, nama);
    baris.addEventListener("click", () => pilihItem(i));
    wadah.appendChild(baris);
  });
}

function pilihItem(i) {
  barisKomposisi.push({
    item_id: i.id,
    kode_item: i.kode_item,
    nama_item: i.nama_item,
    qty_per_karton: "",
  });
  document.getElementById("cari-item").value = "";
  tampilkanHasilItem();
  tampilkanDaftarKomposisi();
  // langsung fokus ke qty baris baru
  const semuaQty = document.querySelectorAll("#komposisi-terpilih .input-qty");
  semuaQty[semuaQty.length - 1].focus();
}

// --- Daftar casing yang sudah dipilih di pop up ---
// Satu baris per item: Kode item | Nama item | Qty / karton | ×
// Selama belum ada item, daftar disembunyikan.
function tampilkanDaftarKomposisi() {
  const wadah = document.getElementById("komposisi-terpilih");
  wadah.innerHTML = "";
  wadah.hidden = barisKomposisi.length === 0;
  if (barisKomposisi.length === 0) return;

  // Baris judul kolom
  const judul = document.createElement("div");
  judul.className = "baris-komposisi judul";
  ["Kode item", "Nama item", "Qty / karton", ""].forEach((t) => {
    const span = document.createElement("span");
    span.textContent = t;
    judul.appendChild(span);
  });
  wadah.appendChild(judul);

  barisKomposisi.forEach((b) => {
    const baris = document.createElement("div");
    baris.className = "baris-komposisi";

    const kode = document.createElement("span");
    kode.className = "kode-item";
    kode.textContent = b.kode_item;

    const nama = document.createElement("span");
    nama.className = "nama-item";
    nama.textContent = b.nama_item;

    const wadahQty = document.createElement("span");
    const qty = document.createElement("input");
    qty.type = "number";
    qty.min = "1";
    qty.required = true;
    qty.className = "input-qty";
    qty.value = b.qty_per_karton;
    qty.addEventListener("input", () => (b.qty_per_karton = qty.value));
    wadahQty.appendChild(qty);

    const hapus = document.createElement("button");
    hapus.type = "button";
    hapus.textContent = "×";
    hapus.title = "Hapus item";
    hapus.addEventListener("click", () => {
      barisKomposisi = barisKomposisi.filter((x) => x !== b);
      tampilkanDaftarKomposisi();
    });

    baris.append(kode, nama, wadahQty, hapus);
    wadah.appendChild(baris);
  });
}

// ========== 4. SIMPAN ==========
async function simpanProduk(event) {
  event.preventDefault();

  if (barisKomposisi.length === 0) {
    tampilkanPesan("pesan", "Tambahkan minimal satu casing", "error");
    return;
  }

  const data = {
    brand_id: Number(document.getElementById("brand").value),
    kode_produk: document
      .getElementById("kode-produk")
      .value.trim()
      .toUpperCase(),
    nama_produk: document
      .getElementById("nama-produk")
      .value.trim()
      .toUpperCase(),
    isi_karton: document.getElementById("isi-karton").value || null,
  };

  try {
    // a. Simpan data produk
    let produkId;
    if (produkDiubah) {
      produkId = produkDiubah.id;
      await API.put(`${URL_PRODUK}/${produkId}`, data);
    } else {
      const baru = await API.post(URL_PRODUK, data);
      produkId = baru.id;
    }

    // b. Komposisi yang dihapus dari daftar
    const idMasih = barisKomposisi.filter((b) => b.id).map((b) => b.id);
    for (const lama of komposisiAwal) {
      if (!idMasih.includes(lama.id))
        await API.hapus(`${URL_KOMPOSISI}/${lama.id}`);
    }

    // c. Komposisi baru dan yang qty-nya berubah
    for (const b of barisKomposisi) {
      const qty = Number(b.qty_per_karton);
      if (!b.id) {
        await API.post(URL_KOMPOSISI, {
          produk_id: produkId,
          item_id: b.item_id,
          qty_per_karton: qty,
        });
      } else {
        const lama = komposisiAwal.find((k) => k.id === b.id);
        if (Number(lama.qty_per_karton) !== qty) {
          await API.put(`${URL_KOMPOSISI}/${b.id}`, { qty_per_karton: qty });
        }
      }
    }

    modal.close();
    tampilkanPesan(
      "pesan",
      produkDiubah ? "Produk berhasil diubah" : "Produk berhasil ditambahkan",
    );
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
    muatData();
  }
}

// ========== 5. HAPUS ==========
async function hapusProduk(p) {
  if (
    !(await konfirmasi(`Hapus produk "${p.nama_produk}" beserta komposisinya?`))
  )
    return;
  try {
    for (const k of komposisiPerProduk[p.id] || []) {
      await API.hapus(`${URL_KOMPOSISI}/${k.id}`);
    }
    await API.hapus(`${URL_PRODUK}/${p.id}`);
    tampilkanPesan("pesan", "Produk berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
    muatData();
  }
}

// ========== PASANG EVENT ==========
document
  .getElementById("tombol-tambah")
  .addEventListener("click", () => bukaModal());
document.getElementById("form-produk").addEventListener("submit", simpanProduk);
document
  .querySelectorAll(".tombol-batal")
  .forEach((btn) =>
    btn.addEventListener("click", () => btn.closest("dialog").close()),
  );
inputCari.addEventListener("input", tampilkanDaftar);
filterBrand.addEventListener("change", tampilkanDaftar);
const inputCariItem = document.getElementById("cari-item");
inputCariItem.addEventListener("input", tampilkanHasilItem);
inputCariItem.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const pertama = document.querySelector("#hasil-item .hasil-baris");
  if (pertama) pertama.click();
});
// Klik di luar kotak cari → tutup hasil cari yang melayang
modal.addEventListener("click", (e) => {
  if (!e.target.closest(".pemilih-item")) {
    document.getElementById("hasil-item").innerHTML = "";
  }
});
muatData();
