// Lingkaran loading di tengah layar selama menunggu jawaban server.
// Dipanggil otomatis oleh api.js, jadi halaman tidak perlu memanggilnya sendiri.
// Dibuat dengan <dialog> agar tampil di atas form pop up dan mengunci layar
// (tombol tidak bisa ditekan dua kali).

const JEDA_TAMPIL = 200; // ms; proses yang lebih cepat dari ini tidak memunculkan loading

let jumlahProses = 0; // banyaknya permintaan yang belum selesai
let pengatur = null; // penunda tampil
let dialog = null;

function buatDialog() {
  dialog = document.createElement("dialog");
  dialog.className = "dialog-memuat";
  dialog.innerHTML = '<div class="putar"></div><p>Mohon tunggu...</p>';
  // Esc tidak boleh menutup loading
  dialog.addEventListener("cancel", (e) => e.preventDefault());
  document.body.appendChild(dialog);
}

function tampilkan() {
  // Muat ulang data di belakang pop up Berhasil/Gagal tidak perlu menutupinya
  if (document.querySelector(".dialog-pesan[open]")) return;
  if (!dialog) buatDialog();
  if (!dialog.open) dialog.showModal();
}

export function mulaiMemuat() {
  jumlahProses++;
  if (jumlahProses > 1) return;
  // Tulisan "tidak ditemukan" disembunyikan dulu (lihat memuat.css)
  document.body.classList.add("sedang-memuat");
  pengatur = setTimeout(tampilkan, JEDA_TAMPIL);
}

export function selesaiMemuat() {
  jumlahProses = Math.max(0, jumlahProses - 1);
  if (jumlahProses > 0) return;
  document.body.classList.remove("sedang-memuat");
  clearTimeout(pengatur);
  if (dialog?.open) dialog.close();
}
