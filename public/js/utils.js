// ============================================
// Fungsi bantu yang dipakai di banyak halaman
// ============================================

// Buat satu sel tabel berisi teks
function buatSel(teks) {
  const td = document.createElement("td");
  td.textContent = teks;
  return td;
}

// Buat tombol dengan label dan fungsi saat diklik
function buatTombol(label, saatDiklik, kelas = "") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  if (kelas) btn.className = kelas;
  btn.addEventListener("click", saatDiklik);
  return btn;
}

// --------------------------------------------
// Kerangka pop up (dipakai 3 fungsi di bawah)
// --------------------------------------------
function buatDialog(jenis, ikonTeks, judulTeks, isiTeks) {
  const dialog = document.createElement("dialog");
  dialog.className = `dialog-pesan dialog-${jenis}`;

  const ikon = document.createElement("div");
  ikon.className = "dialog-ikon";
  ikon.textContent = ikonTeks;

  const judul = document.createElement("h3");
  judul.textContent = judulTeks;

  const isi = document.createElement("p");
  isi.textContent = isiTeks;

  dialog.append(ikon, judul, isi);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  return dialog;
}

// 1. Pesan Berhasil / Gagal, ditutup dengan OK
//    (parameter idElemen dibiarkan supaya kode halaman lama tetap jalan)
function tampilkanPesan(idElemen, teks, jenis = "sukses") {
  const gagal = jenis === "error";
  const dialog = buatDialog(
    jenis,
    gagal ? "✕" : "✓",
    gagal ? "Gagal" : "Berhasil",
    teks,
  );

  const tombol = buatTombol("OK", () => dialog.close());
  dialog.appendChild(tombol);
  dialog.showModal();
  tombol.focus();
}

// 2. Konfirmasi Ya / Batal  -> hasil: true / false
//    Pakai: if (!(await konfirmasi("Hapus data ini?"))) return;
function konfirmasi(teks, labelYa = "Ya, lanjutkan") {
  return new Promise((selesai) => {
    const dialog = buatDialog("tanya", "?", "Konfirmasi", teks);
    let hasil = false;

    const aksi = document.createElement("div");
    aksi.className = "dialog-aksi";
    const batal = buatTombol("Batal", () => dialog.close(), "sekunder");
    const ya = buatTombol(labelYa, () => {
      hasil = true;
      dialog.close();
    });
    aksi.append(batal, ya);

    dialog.appendChild(aksi);
    dialog.addEventListener("close", () => selesai(hasil));
    dialog.showModal();
    ya.focus();
  });
}

// 3. Minta isian angka -> hasil: angka, atau null kalau dibatalkan
//    Pakai: const qty = await mintaAngka("Qty", "Jumlah karton", 0);
function mintaAngka(judulTeks, labelTeks, nilaiAwal = "") {
  return new Promise((selesai) => {
    const dialog = buatDialog("tanya", "#", judulTeks, labelTeks);
    let hasil = null;

    const form = document.createElement("form");
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.required = true;
    input.value = nilaiAwal;
    input.className = "dialog-input";

    const aksi = document.createElement("div");
    aksi.className = "dialog-aksi";
    const batal = buatTombol("Batal", () => dialog.close(), "sekunder");
    const simpan = document.createElement("button");
    simpan.type = "submit";
    simpan.textContent = "Simpan";
    aksi.append(batal, simpan);

    form.append(input, aksi);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      hasil = Number(input.value);
      dialog.close();
    });

    dialog.appendChild(form);
    dialog.addEventListener("close", () => selesai(hasil));
    dialog.showModal();
    input.select();
  });
}

// ===== Tandai menu nav halaman yang sedang dibuka =====
(function tandaiMenuAktif() {
  // Halaman per brand ikut menandai menu induknya
  const halaman = location.pathname
    .replace("perakitan-brand.html", "perakitan.html")
    .replace("form-estimasi-brand.html", "form-estimasi.html");

  document.querySelectorAll("nav a").forEach((a) => {
    const link = a.getAttribute("href");
    const cocok =
      link === "/"
        ? halaman === "/" || halaman === "/index.html"
        : halaman === link;
    if (cocok) a.classList.add("aktif");
  });
})();

// ===== Bungkus setiap tabel supaya hanya tabelnya yang bisa digeser ke samping =====
(function bungkusTabel() {
  document.querySelectorAll("table.tabel-item").forEach((tabel) => {
    if (tabel.parentElement.classList.contains("gulir-tabel")) return; // sudah dibungkus
    const bungkus = document.createElement("div");
    bungkus.className = "gulir-tabel";
    tabel.before(bungkus);
    bungkus.appendChild(tabel);
  });
})();
