// Halaman Warna: tampilkan (tabel), cari, tambah, ubah, hapus
// Simpan di: public/js/pages/warna.js
const URL_WARNA = "/api/warna";

let semuaWarna = []; // data dari server, disimpan untuk pencarian
let idDiubah = null; // null = mode tambah, berisi id = mode ubah

const modal = document.getElementById("modal-warna");
const inputNama = document.getElementById("nama-warna");
const inputKode = document.getElementById("kode-warna");
const inputMasterbatch = document.getElementById("kode-masterbatch");
const inputCari = document.getElementById("cari-warna");

// 1. Ambil data dari server
async function muatWarna() {
  try {
    semuaWarna = await API.get(URL_WARNA);
    tampilkanTabel();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

// Buat satu sel <td> berisi teks
function buatSel(teks, kelas = "") {
  const td = document.createElement("td");
  td.textContent = teks;
  if (kelas) td.className = kelas;
  return td;
}

// 2. Tampilkan tabel (sudah difilter sesuai kotak cari)
function tampilkanTabel() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const hasil = semuaWarna.filter(
    (w) =>
      w.warna.includes(kataCari) ||
      w.kode_warna.includes(kataCari) ||
      (w.kode_masterbatch || "").includes(kataCari),
  );

  document.getElementById("jumlah-warna").textContent =
    `${semuaWarna.length} warna`;
  const tbody = document.getElementById("isi-tabel-warna");
  tbody.innerHTML = "";

  if (hasil.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="kosong">Warna tidak ditemukan</td></tr>';
    return;
  }

  hasil.forEach((w, index) => {
    const tr = document.createElement("tr");

    tr.appendChild(buatSel(index + 1));
    tr.appendChild(buatSel(w.warna));
    tr.appendChild(buatSel(w.kode_warna));
    // Kode masterbatch boleh kosong, tampilkan "-"
    tr.appendChild(buatSel(w.kode_masterbatch || "-"));

    // Kolom aksi (class aksi-item otomatis disembunyikan untuk selain technician)
    // Tombol dibungkus div supaya selalu sejajar dan sama lebar
    const aksi = document.createElement("td");
    aksi.className = "aksi-item";
    const wadahTombol = document.createElement("div");
    wadahTombol.className = "tombol-baris";
    wadahTombol.appendChild(buatTombol("Ubah", () => bukaModal(w)));
    wadahTombol.appendChild(buatTombol("Hapus", () => hapusWarna(w), "tolak"));
    aksi.appendChild(wadahTombol);
    tr.appendChild(aksi);

    tbody.appendChild(tr);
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
  inputMasterbatch.value = w ? w.kode_masterbatch || "" : "";
  modal.showModal();
  inputNama.focus();
}

// 4. Simpan dari pop up (tambah atau ubah)
async function simpanWarna(event) {
  event.preventDefault();
  const data = {
    warna: inputNama.value.trim().toUpperCase(),
    kode_warna: inputKode.value.trim().toUpperCase(),
    kode_masterbatch: inputMasterbatch.value.trim().toUpperCase(),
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
inputCari.addEventListener("input", tampilkanTabel);
muatWarna();

// Enter di pop up warna: pindah ke kotak berikutnya, bukan langsung simpan.
// Di kotak terakhir, Enter baru menyimpan.
document.getElementById("form-warna").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
  const kotak = [
    ...e.currentTarget.querySelectorAll("input:not([type=hidden])"),
  ];
  const i = kotak.indexOf(e.target);
  if (i < kotak.length - 1) {
    e.preventDefault();
    kotak[i + 1].focus();
  }
});
