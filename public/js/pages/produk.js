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

const tampilanDaftar = document.getElementById("produk-daftar");
const formProduk = document.getElementById("form-produk");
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
  const komposisi = urutAbjad([...(komposisiPerProduk[p.id] || [])]);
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
  aksi.appendChild(buatTombol("Ubah", () => bukaForm(p)));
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

// ========== 3. HALAMAN TAMBAH / UBAH PRODUK ==========
// Daftar disembunyikan, form tampil satu halaman penuh (seperti Input SO)
function tampilkanForm(tampil) {
  tampilanDaftar.hidden = tampil;
  formProduk.hidden = !tampil;
  window.scrollTo(0, 0);
}

function bukaForm(p = null) {
  produkDiubah = p;
  document.getElementById("judul-form").textContent = p
    ? "Ubah Produk"
    : "Tambah Produk Baru";
  document.getElementById("brand").value = p ? p.brand_id : filterBrand.value;
  document.getElementById("kode-produk").value = p ? p.kode_produk || "" : "";
  document.getElementById("nama-produk").value = p ? p.nama_produk : "";
  document.getElementById("isi-karton").value = p ? (p.isi_karton ?? "") : "";
  document.getElementById("cari-item").value = "";

  // Salin komposisi lama ke daftar di pop up
  komposisiAwal = p ? komposisiPerProduk[p.id] || [] : [];
  barisKomposisi = urutAbjad(komposisiAwal.map((k) => ({ ...k })));

  tampilkanHasilItem();
  tutupPanelWarna();
  tampilkanDaftarKomposisi();
  tampilkanForm(true);
}

// --- Pencarian casing (hasil melayang di bawah kotak cari) ---
// Item dikelompokkan per casing, jadi yang muncul di hasil cari
// adalah casing-nya, bukan tiap warna.
function kelompokkanPerCasing() {
  const peta = {};
  semuaItem.forEach((i) => {
    if (!peta[i.casing_id]) {
      peta[i.casing_id] = {
        casing_id: i.casing_id,
        no_seri: i.no_seri,
        nama_casing: i.nama_casing,
        items: [],
      };
    }
    peta[i.casing_id].items.push(i);
  });
  return Object.values(peta);
}

function tampilkanHasilItem() {
  const kata = document.getElementById("cari-item").value.trim().toUpperCase();
  const wadah = document.getElementById("hasil-item");
  wadah.innerHTML = "";
  if (!kata) return;

  const hasil = kelompokkanPerCasing()
    .filter((c) => {
      const kodeItem = c.items.map((i) => i.kode_item).join(" ");
      const teks = `${c.no_seri || ""} ${c.nama_casing} ${kodeItem}`;
      return teks.toUpperCase().includes(kata);
    })
    .slice(0, 8);

  if (hasil.length === 0) {
    wadah.innerHTML = '<div class="hasil-kosong">Casing tidak ditemukan</div>';
    return;
  }
  hasil.forEach((c) => {
    const baris = document.createElement("div");
    baris.className = "hasil-baris";
    const kode = document.createElement("strong");
    kode.textContent = c.no_seri || "-";
    const nama = document.createElement("span");
    nama.textContent = c.nama_casing;
    const jumlah = document.createElement("span");
    jumlah.className = "jumlah-warna";
    jumlah.textContent = `${c.items.length} warna`;
    baris.append(kode, nama, jumlah);
    baris.addEventListener("click", () => pilihCasing(c));
    wadah.appendChild(baris);
  });
}

// --- Panel warna: muncul setelah casing dipilih ---
let casingDipilih = null;

function pilihCasing(c) {
  document.getElementById("cari-item").value = "";
  document.getElementById("hasil-item").innerHTML = "";

  // Casing dengan satu warna saja: langsung masuk daftar, tanpa kotak warna
  if (c.items.length === 1) {
    const item = c.items[0];
    tutupPanelWarna();
    if (!barisKomposisi.some((b) => b.item_id === item.id)) tambahBaris(item);
  } else {
    casingDipilih = c;
    tampilkanPanelWarna();
  }

  // Kursor kembali ke kotak cari casing (qty diisi belakangan)
  document.getElementById("cari-item").focus();
}

function tutupPanelWarna() {
  casingDipilih = null;
  document.getElementById("panel-warna").hidden = true;
}

function tampilkanPanelWarna() {
  const panel = document.getElementById("panel-warna");
  if (!casingDipilih) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  document.getElementById("panel-no-seri").textContent =
    casingDipilih.no_seri || "";
  document.getElementById("panel-nama-casing").textContent =
    casingDipilih.nama_casing;

  const wadah = document.getElementById("daftar-warna");
  wadah.innerHTML = "";

  casingDipilih.items.forEach((i) => {
    const sudahAda = barisKomposisi.some((b) => b.item_id === i.id);

    // Satu kotak per warna; klik di mana saja pada kotak = centang
    const kotak = document.createElement("label");
    kotak.className = "pilihan-warna" + (sudahAda ? " terpilih" : "");

    const centang = document.createElement("input");
    centang.type = "checkbox";
    centang.checked = sudahAda;
    centang.addEventListener("change", () => {
      if (centang.checked) tambahBaris(i);
      else hapusBaris(i.id);
      kotak.classList.toggle("terpilih", centang.checked);
    });

    const teks = document.createElement("span");
    teks.className = "teks-warna";
    const nama = document.createElement("span");
    nama.className = "nama-warna";
    nama.textContent = i.warna;
    const kode = document.createElement("span");
    kode.className = "kode-warna";
    kode.textContent = i.kode_item;
    teks.append(nama, kode);

    kotak.append(centang, teks);
    wadah.appendChild(kotak);
  });
}

// Tambah satu warna ke daftar komposisi, lalu urutkan abjad nama item
function tambahBaris(i) {
  barisKomposisi.push({
    item_id: i.id,
    kode_item: i.kode_item,
    nama_item: i.nama_item,
    qty_per_karton: "",
  });
  urutAbjad(barisKomposisi);
  tampilkanDaftarKomposisi();
}

// Urutkan daftar item A–Z berdasarkan nama item
function urutAbjad(daftar) {
  return daftar.sort((a, b) => a.nama_item.localeCompare(b.nama_item, "id"));
}

function hapusBaris(itemId) {
  barisKomposisi = barisKomposisi.filter((b) => b.item_id !== itemId);
  tampilkanDaftarKomposisi();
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
    // Enter / panah bawah = pindah ke kotak qty di bawahnya
    // Panah atas = pindah ke kotak qty di atasnya
    // (angka tidak ikut naik/turun, form tidak tersimpan)
    qty.addEventListener("keydown", (e) => {
      let arah = 0;
      if (e.key === "Enter" || e.key === "ArrowDown") arah = 1;
      if (e.key === "ArrowUp") arah = -1;
      if (arah === 0) return;
      e.preventDefault();
      const semuaQty = [
        ...document.querySelectorAll("#komposisi-terpilih .input-qty"),
      ];
      const tujuan = semuaQty[semuaQty.indexOf(qty) + arah];
      if (tujuan) {
        tujuan.focus();
        tujuan.select(); // isi lama langsung terseleksi, tinggal ketik
      }
    });
    wadahQty.appendChild(qty);

    const hapus = document.createElement("button");
    hapus.type = "button";
    hapus.textContent = "×";
    hapus.title = "Hapus item";
    hapus.addEventListener("click", () => {
      hapusBaris(b.item_id);
      tampilkanPanelWarna(); // centang di panel ikut hilang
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

    tampilkanForm(false);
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
  .addEventListener("click", () => bukaForm());
formProduk.addEventListener("submit", simpanProduk);
document
  .getElementById("tombol-kembali")
  .addEventListener("click", () => tampilkanForm(false));
inputCari.addEventListener("input", tampilkanDaftar);
filterBrand.addEventListener("change", tampilkanDaftar);
const inputCariItem = document.getElementById("cari-item");
inputCariItem.addEventListener("input", tampilkanHasilItem);
// Keyboard di kotak cari casing:
// panah bawah/atas = pindah pilihan, Enter = pilih yang disorot (default paling atas)
inputCariItem.addEventListener("keydown", (e) => {
  const semuaHasil = [...document.querySelectorAll("#hasil-item .hasil-baris")];
  const aktif = semuaHasil.findIndex((b) => b.classList.contains("aktif"));

  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    if (semuaHasil.length === 0) return;
    e.preventDefault();
    let baru = e.key === "ArrowDown" ? aktif + 1 : aktif - 1;
    if (baru < 0) baru = semuaHasil.length - 1;
    if (baru >= semuaHasil.length) baru = 0;
    semuaHasil.forEach((b, i) => b.classList.toggle("aktif", i === baru));
    return;
  }

  if (e.key === "Enter") {
    e.preventDefault(); // jangan sampai form tersimpan
    const dipilih = semuaHasil[aktif] || semuaHasil[0];
    if (dipilih) dipilih.click();
  }
});
document.getElementById("tutup-panel-warna").addEventListener("click", () => {
  tutupPanelWarna();
  inputCariItem.focus();
});
// Klik di luar kotak cari → tutup hasil cari yang melayang
formProduk.addEventListener("click", (e) => {
  if (!e.target.closest(".pemilih-item")) {
    document.getElementById("hasil-item").innerHTML = "";
  }
});
muatData();
