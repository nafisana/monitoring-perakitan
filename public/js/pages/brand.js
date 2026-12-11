// Halaman Brand: tampilkan, cari, tambah, ubah, hapus
const URL_BRAND = "/api/brand";

let semuaBrand = []; // data dari server, disimpan untuk pencarian
let idDiubah = null; // null = mode tambah, berisi id = mode ubah

const modal = document.getElementById("modal-brand");
const inputNama = document.getElementById("nama-brand");
const inputCari = document.getElementById("cari-brand");

// 1. Ambil data dari server
async function muatBrand() {
  try {
    semuaBrand = await API.get(URL_BRAND);
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// 2. Tampilkan daftar (sudah difilter sesuai kotak cari)
function tampilkanDaftar() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const hasil = semuaBrand.filter((b) =>
    b.nama_brand.toUpperCase().includes(kataCari),
  );

  document.getElementById("jumlah-brand").textContent =
    `${semuaBrand.length} brand`;
  const ul = document.getElementById("daftar-brand");
  ul.innerHTML = "";

  if (hasil.length === 0) {
    ul.innerHTML = '<li class="kosong">Brand tidak ditemukan</li>';
    return;
  }

  hasil.forEach((b, index) => {
    const li = document.createElement("li");

    const kiri = document.createElement("span");
    const nomor = document.createElement("span");
    nomor.className = "nomor";
    nomor.textContent = index + 1;
    kiri.appendChild(nomor);
    kiri.append(b.nama_brand);

    const kanan = document.createElement("span");
    kanan.appendChild(buatTombol("Ubah", () => bukaModal(b)));
    kanan.appendChild(buatTombol("Hapus", () => hapusBrand(b), "tolak"));

    li.appendChild(kiri);
    li.appendChild(kanan);
    ul.appendChild(li);
  });
}

// 3. Buka pop up. Tanpa data = tambah, dengan data = ubah
function bukaModal(b = null) {
  idDiubah = b ? b.id : null;
  document.getElementById("judul-modal").textContent = b
    ? "Ubah Brand"
    : "Tambah Brand Baru";
  inputNama.value = b ? b.nama_brand : "";
  modal.showModal();
  inputNama.focus();
}

// 4. Simpan dari pop up (tambah atau ubah)
async function simpanBrand(event) {
  event.preventDefault();
  const data = { nama_brand: inputNama.value.trim().toUpperCase() };
  try {
    if (idDiubah) {
      await API.put(`${URL_BRAND}/${idDiubah}`, data);
      modal.close();
      tampilkanPesan("pesan", "Brand berhasil diubah");
    } else {
      await API.post(URL_BRAND, data);
      modal.close();
      tampilkanPesan("pesan", "Brand berhasil ditambahkan");
    }
    muatBrand();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// 5. Hapus brand
async function hapusBrand(b) {
  if (!(await konfirmasi(`Hapus brand "${b.nama_brand}"?`))) return;
  try {
    await API.hapus(`${URL_BRAND}/${b.id}`);
    tampilkanPesan("pesan", "Brand berhasil dihapus");
    muatBrand();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Pasang semua event saat halaman dibuka
document
  .getElementById("tombol-tambah")
  .addEventListener("click", () => bukaModal());
document
  .getElementById("tombol-batal")
  .addEventListener("click", () => modal.close());
document.getElementById("form-brand").addEventListener("submit", simpanBrand);
inputCari.addEventListener("input", tampilkanDaftar);
muatBrand();
