// Lingkaran "Mohon tunggu..." di tengah layar selama menunggu jawaban server.
// Dipanggil otomatis oleh api.js, jadi halaman tidak perlu memanggilnya sendiri.
// Aturan tetap: selama "Mohon tunggu..." tampil, isi halaman TIDAK terlihat
// (buka halaman, pindah tab, ganti pilihan, simpan, hapus). Isian yang sudah
// diketik tidak hilang karena hanya disembunyikan (lihat memuat.css).
// Dibuat dengan <dialog> agar tampil di atas form pop up dan mengunci layar
// (tombol tidak bisa ditekan dua kali).

let jumlahProses = 0; // banyaknya permintaan yang belum selesai
let dialog = null;

function buatDialog() {
  dialog = document.createElement("dialog");
  dialog.className = "dialog-memuat";
  dialog.innerHTML = '<div class="putar"></div><p>Mohon tunggu...</p>';
  // Esc tidak boleh menutup loading
  dialog.addEventListener("cancel", (e) => e.preventDefault());
  document.body.appendChild(dialog);
}

export function mulaiMemuat() {
  jumlahProses++;
  if (jumlahProses > 1) return;
  // Muat ulang data di belakang pop up Berhasil/Gagal: pop up tetap di depan
  if (document.querySelector(".dialog-pesan[open]")) return;
  document.body.classList.add("sedang-memuat");
  if (!dialog) buatDialog();
  if (!dialog.open) dialog.showModal();
}

export function selesaiMemuat() {
  jumlahProses = Math.max(0, jumlahProses - 1);
  if (jumlahProses > 0) return;
  document.body.classList.remove("sedang-memuat");
  if (dialog?.open) dialog.close();
}
