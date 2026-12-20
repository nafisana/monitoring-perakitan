// Fungsi bantu isian form

// Enter di form: pindah ke kotak berikutnya, bukan langsung simpan.
// Di kotak terakhir, Enter baru menyimpan. Pakai: <form @keydown="enterPindahKotak">
export function enterPindahKotak(e) {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
  const kotak = [
    ...e.currentTarget.querySelectorAll("input:not([type=hidden])"),
  ];
  const i = kotak.indexOf(e.target);
  if (i < kotak.length - 1) {
    e.preventDefault();
    kotak[i + 1].focus();
  }
}
