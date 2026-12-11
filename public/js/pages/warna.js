// Halaman Warna: tampilkan, cari, tambah, ubah, hapus
const URL_WARNA = "/api/warna";

let semuaWarna = []; // data dari server, disimpan untuk pencarian
let idDiubah = null; // null = mode tambah, berisi id = mode ubah

const modal = document.getElementById("modal-warna");
const inputNama = document.getElementById("nama-warna");
const inputKode = document.getElementById("kode-warna");
const inputCari = document.getElementById("cari-warna");

// 1. Ambil data dari server
async function muatWarna() {
  try {
    semuaWarna = await API.get(URL_WARNA);
    tampilkanDaftar();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// 2. Tampilkan daftar (sudah difilter sesuai kotak cari)
function tampilkanDaftar() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const hasil = semuaWarna.filter(
    (w) => w.warna.includes(kataCari) || w.kode_warna.includes(kataCari),
  );

  document.getElementById("jumlah-warna").textContent =
    `${semuaWarna.length} warna`;
  const ul = document.getElementById("daftar-warna");
  ul.innerHTML = "";

  if (hasil.length === 0) {
    ul.innerHTML = '<li class="kosong">Warna tidak ditemukan</li>';
    return;
  }

  hasil.forEach((w, index) => {
    const li = document.createElement("li");

    const kiri = document.createElement("span");
    const nomor = document.createElement("span");
    nomor.className = "nomor";
    nomor.textContent = index + 1;
    const kode = document.createElement("span");
    kode.className = "kode";
    kode.textContent = w.kode_warna;
    kiri.appendChild(nomor);
    kiri.append(w.warna);
    kiri.appendChild(kode);

    const kanan = document.createElement("span");
    kanan.appendChild(buatTombol("Ubah", () => bukaModal(w)));
    kanan.appendChild(buatTombol("Hapus", () => hapusWarna(w), "tolak"));

    li.appendChild(kiri);
    li.appendChild(kanan);
    ul.appendChild(li);
  });
}

// 3. Buka pop up. Tanpa data = tambah, dengan data = ubah
function bukaModal(w = null) {
  idDiubah = w ? w.id : null;
  document.getElementById("judul-modal").textContent = w
    ? "Ubah Warna"
    : "Tambah Warna Baru";
  inputNama.value = w ? w.warna : "";
  inputKode.value = w ? w.kode_warna : "";
  modal.showModal();
  inputNama.focus();
}

// 4. Simpan dari pop up (tambah atau ubah)
async function simpanWarna(event) {
  event.preventDefault();
  const data = {
    warna: inputNama.value.trim().toUpperCase(),
    kode_warna: inputKode.value.trim().toUpperCase(),
  };
  try {
    if (idDiubah) {
      await API.put(`${URL_WARNA}/${idDiubah}`, data);
      modal.close();
      tampilkanPesan("pesan", "Warna berhasil diubah");
    } else {
      await API.post(URL_WARNA, data);
      modal.close();
      tampilkanPesan("pesan", "Warna berhasil ditambahkan");
    }
    muatWarna();
  } catch (err) {
    // pop up form tetap terbuka, pesan gagal muncul di atasnya
    tampilkanPesan("pesan", err.message, "error");
  }
}

// 5. Hapus warna
async function hapusWarna(w) {
  if (!(await konfirmasi(`Hapus warna "${w.warna}"?`))) return;
  try {
    await API.hapus(`${URL_WARNA}/${w.id}`);
    tampilkanPesan("pesan", "Warna berhasil dihapus");
    muatWarna();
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
document.getElementById("form-warna").addEventListener("submit", simpanWarna);
inputCari.addEventListener("input", tampilkanDaftar);
muatWarna();
