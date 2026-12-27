// Aturan semua isian angka, dipasang otomatis di setiap halaman lewat halaman.js:
//  - Panah atas/bawah dan roda mouse tidak pernah menambah atau mengurangi angka
//  - Di tabel: Enter / panah bawah = baris berikutnya, panah atas = baris sebelumnya,
//    di kolom yang sama
// Halaman yang punya aturan sendiri (Marketing, Estimasi Order) tetap memakai aturannya.
const ISIAN_ANGKA = 'input[type="number"]';
const ARAH = { Enter: 1, ArrowDown: 1, ArrowUp: -1 };

// Kotak di kolom yang sama pada baris berikutnya / sebelumnya.
// Baris yang disembunyikan pencarian dan kotak yang dikunci dilewati
function kotakSekolom(kotak, arah) {
  const td = kotak.closest("td");
  let baris = td.parentElement;
  do {
    baris = arah > 0 ? baris.nextElementSibling : baris.previousElementSibling;
    const tujuan = baris?.cells[td.cellIndex]?.querySelector(ISIAN_ANGKA);
    if (tujuan && !baris.hidden && !tujuan.disabled) return tujuan;
  } while (baris);
  return null;
}

function tekanTombol(e) {
  const arah = ARAH[e.key];
  if (!arah || e.defaultPrevented || !e.target.matches(ISIAN_ANGKA)) return;
  const diTabel = e.target.closest("td");
  // Enter di form biasa tetap mengikuti aturan formnya
  if (e.key === "Enter" && !diTabel) return;
  e.preventDefault();
  if (!diTabel) return;
  const tujuan = kotakSekolom(e.target, arah);
  tujuan?.focus();
  tujuan?.select(); // isi lama langsung terseleksi, tinggal ketik
}

// Dikunci sesaat, supaya roda mouse menggulir halaman dan angkanya tetap
function putarRoda(e) {
  const kotak = document.activeElement;
  if (e.target !== kotak || !kotak.matches(ISIAN_ANGKA) || kotak.readOnly)
    return;
  kotak.readOnly = true;
  setTimeout(() => (kotak.readOnly = false));
}

export function pasangIsianAngka() {
  document.addEventListener("keydown", tekanTombol);
  document.addEventListener("wheel", putarRoda, {
    capture: true,
    passive: true,
  });
}
