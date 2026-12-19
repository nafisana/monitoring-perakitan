// Halaman Sparepart
// Simpan di: public/js/pages/sparepart.js
const URL_SPAREPART = "/api/sparepart";
const MAKS_GAMBAR = 2 * 1024 * 1024; // 2 MB, sama dengan batas di backend

let semuaSparepart = [];
let sparepartDiubah = null; // null = tambah, berisi data = ubah
let fileGambarBaru = null; // file gambar yang baru dipilih
let gambarDihapus = false; // true = gambar lama mau dihapus

const modal = document.getElementById("modal-sparepart");
const form = document.getElementById("form-sparepart");
const inputCari = document.getElementById("cari-sparepart");
const inputFile = document.getElementById("file-gambar");
const tombolHapusGambar = document.getElementById("hapus-gambar");
const pratinjau = document.getElementById("pratinjau-gambar");

// ========== 1. AMBIL DATA ==========
async function muatData() {
  try {
    semuaSparepart = await API.get(URL_SPAREPART);
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 2. TAMPILKAN DAFTAR ==========
function tampilkanDaftar() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const hasil = semuaSparepart.filter((s) =>
    `${s.kode} ${s.nama_barang} ${s.ukuran || ""}`
      .toUpperCase()
      .includes(kataCari),
  );

  document.getElementById("jumlah-sparepart").textContent =
    `${semuaSparepart.length} sparepart`;
  const wadah = document.getElementById("daftar-sparepart");
  wadah.innerHTML = "";

  if (hasil.length === 0) {
    wadah.innerHTML = '<p class="kosong">Sparepart tidak ditemukan</p>';
    return;
  }
  hasil.forEach((s) => wadah.appendChild(buatKartu(s)));
}

// Ikon gambar (pemandangan) untuk sparepart yang belum punya gambar
const IKON_GAMBAR =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';

// Kotak gambar: gambar kalau ada, ikon gambar kalau kosong
function isiKotakGambar(kotak, alamat) {
  kotak.innerHTML = "";
  if (alamat) {
    const img = document.createElement("img");
    img.src = alamat;
    img.alt = "Gambar sparepart";
    kotak.appendChild(img);
  } else {
    const ikon = document.createElement("span");
    ikon.className = "tanpa-gambar";
    ikon.title = "Belum ada gambar";
    ikon.innerHTML = IKON_GAMBAR;
    kotak.appendChild(ikon);
  }
}

// Satu sparepart = satu kartu kecil: gambar di atas, kode + nama + ukuran di bawah
function buatKartu(s) {
  const kartu = document.createElement("div");
  kartu.className = "kartu-sparepart";

  // Gambar (klik = buka ukuran penuh di tab baru)
  const kotak = document.createElement(s.gambar ? "a" : "div");
  kotak.className = "kotak-gambar";
  if (s.gambar) {
    kotak.href = s.gambar;
    kotak.target = "_blank";
    kotak.title = "Lihat gambar";
  }
  isiKotakGambar(kotak, s.gambar);

  // Menu ⋯ melayang di pojok kanan atas gambar
  const aksi = document.createElement("div");
  aksi.className = "aksi-kartu";
  aksi.appendChild(buatMenu(s));

  // Teks di bawah gambar
  const info = document.createElement("div");
  info.className = "info-sparepart";
  const kode = document.createElement("div");
  kode.className = "kode-sparepart";
  kode.textContent = s.kode;
  const nama = document.createElement("div");
  nama.className = "nama-sparepart";
  nama.textContent = s.nama_barang;
  const ukuran = document.createElement("div");
  ukuran.className = "ukuran-sparepart";
  ukuran.textContent = `Ukuran: ${s.ukuran || "-"}`;
  info.append(kode, nama, ukuran);

  kartu.append(kotak, aksi, info);
  return kartu;
}

// Menu "⋯": Ubah / Hapus
function buatMenu(s) {
  const wadah = document.createElement("div");
  wadah.className = "menu-kartu";

  const daftar = document.createElement("div");
  daftar.className = "daftar-menu";
  daftar.hidden = true;
  daftar.append(
    buatTombol("Ubah sparepart", () => {
      tutupSemuaMenu();
      bukaModal(s);
    }),
    buatTombol(
      "Hapus sparepart",
      () => {
        tutupSemuaMenu();
        hapusSparepart(s);
      },
      "menu-bahaya",
    ),
  );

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

  wadah.append(tombol, daftar);
  return wadah;
}

function tutupSemuaMenu() {
  document.querySelectorAll(".daftar-menu").forEach((m) => (m.hidden = true));
}

// ========== 3. POP UP TAMBAH / UBAH ==========
function bukaModal(s = null) {
  sparepartDiubah = s;
  fileGambarBaru = null;
  gambarDihapus = false;
  inputFile.value = "";

  document.getElementById("judul-modal").textContent = s
    ? "Ubah Sparepart"
    : "Tambah Sparepart Baru";
  document.getElementById("kode").value = s ? s.kode : "";
  document.getElementById("nama-barang").value = s ? s.nama_barang : "";
  document.getElementById("ukuran").value = s ? s.ukuran || "" : "";

  tampilkanPratinjau();
  modal.showModal();
  document.getElementById("kode").focus();
}

// Pratinjau gambar di pop up: file baru > gambar lama > kosong
function tampilkanPratinjau() {
  let alamat = null;
  if (fileGambarBaru) alamat = URL.createObjectURL(fileGambarBaru);
  else if (sparepartDiubah && !gambarDihapus) alamat = sparepartDiubah.gambar;

  isiKotakGambar(pratinjau, alamat);
  tombolHapusGambar.hidden = !alamat;
}

function pilihGambar() {
  const file = inputFile.files[0];
  if (!file) return;
  if (file.size > MAKS_GAMBAR) {
    inputFile.value = "";
    tampilkanPesan("pesan", "Ukuran gambar maksimal 2 MB", "error");
    return;
  }
  fileGambarBaru = file;
  gambarDihapus = false;
  tampilkanPratinjau();
}

function hapusGambar() {
  fileGambarBaru = null;
  inputFile.value = "";
  gambarDihapus = true;
  tampilkanPratinjau();
}

// ========== 4. SIMPAN ==========
// Data dikirim sebagai FormData (bukan JSON) karena ada file gambar
async function kirimFormData(url, method, formData) {
  const res = await fetch(url, { method, body: formData });
  const data = await res.json();
  if (!res.ok) throw new Error(data.pesan || "Terjadi kesalahan");
  return data;
}

async function simpanSparepart(event) {
  event.preventDefault();
  const fd = new FormData();
  fd.append("kode", document.getElementById("kode").value.trim());
  fd.append("nama_barang", document.getElementById("nama-barang").value.trim());
  fd.append("ukuran", document.getElementById("ukuran").value.trim());
  if (fileGambarBaru) fd.append("gambar", fileGambarBaru);
  if (gambarDihapus) fd.append("hapus_gambar", "1");

  try {
    if (sparepartDiubah) {
      await kirimFormData(`${URL_SPAREPART}/${sparepartDiubah.id}`, "PUT", fd);
      tampilkanPesan("pesan", "Sparepart berhasil diubah");
    } else {
      await kirimFormData(URL_SPAREPART, "POST", fd);
      tampilkanPesan("pesan", "Sparepart berhasil disimpan");
    }
    modal.close();
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 5. HAPUS ==========
async function hapusSparepart(s) {
  if (!(await konfirmasi(`Hapus sparepart "${s.nama_barang}"?`))) return;
  try {
    await API.hapus(`${URL_SPAREPART}/${s.id}`);
    tampilkanPesan("pesan", "Sparepart berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// ========== 6. ENTER PINDAH KOLOM ==========
// Enter = pindah ke kolom berikutnya. Di kolom terakhir, Enter = simpan.
form.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
  e.preventDefault();
  const kolom = [...form.querySelectorAll("input[type='text']")];
  const berikutnya = kolom[kolom.indexOf(e.target) + 1];
  if (berikutnya) {
    berikutnya.focus();
    berikutnya.select();
  } else {
    form.requestSubmit();
  }
});

// ========== 7. PASANG EVENT ==========
document
  .getElementById("tombol-tambah")
  .addEventListener("click", () => bukaModal());
form.addEventListener("submit", simpanSparepart);
form
  .querySelector(".tombol-batal")
  .addEventListener("click", () => modal.close());
inputFile.addEventListener("change", pilihGambar);
tombolHapusGambar.addEventListener("click", hapusGambar);
inputCari.addEventListener("input", tampilkanDaftar);
document.addEventListener("click", tutupSemuaMenu);

muatData();
