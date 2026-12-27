// Fungsi bantu tanggal & angka, dipakai banyak halaman

// Date -> "YYYY-MM-DD"
export function keTeksTanggal(t) {
  const bulan = String(t.getMonth() + 1).padStart(2, "0");
  const tgl = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${bulan}-${tgl}`;
}

// Hari ini -> "YYYY-MM-DD"
export function hariIni() {
  return keTeksTanggal(new Date());
}

// "2026-12-14" + 2 hari -> "2026-12-16" (n boleh negatif)
export function tambahHari(teks, n) {
  const t = new Date(teks + "T00:00:00");
  t.setDate(t.getDate() + n);
  return keTeksTanggal(t);
}

// Tanggal apa pun -> Senin di minggu itu ("YYYY-MM-DD")
export function keSenin(teks) {
  const t = new Date(teks + "T00:00:00");
  const hari = t.getDay(); // 0 = Minggu, 1 = Senin, ... 6 = Sabtu
  t.setDate(t.getDate() - (hari === 0 ? 6 : hari - 1));
  return keTeksTanggal(t);
}

// "2026-12-14" -> "14 Des 2026"
export function formatTanggal(teks) {
  if (!teks) return "-";
  const t = new Date(String(teks).slice(0, 10) + "T00:00:00");
  return t.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Waktu dari database (UTC) -> jam WIB, contoh: "12 Des 2026 08.28"
export function formatWaktu(teks) {
  if (!teks) return "-";
  const t = new Date(String(teks).replace(" ", "T").slice(0, 19) + "Z");
  return t.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

// Periode: "14–19 Des 2026", beda bulan: "28 Des 2026 – 2 Jan 2027"
// Tanpa tanggal selesai: dianggap Senin–Sabtu
export function formatPeriode(mulai, selesai) {
  if (!mulai) return "-";
  const dari = new Date(String(mulai).slice(0, 10) + "T00:00:00");
  const sampai = selesai
    ? new Date(String(selesai).slice(0, 10) + "T00:00:00")
    : new Date(dari.getFullYear(), dari.getMonth(), dari.getDate() + 5);
  const opsi = { day: "numeric", month: "short", year: "numeric" };
  const teksSampai = sampai.toLocaleDateString("id-ID", opsi);
  if (
    dari.getMonth() === sampai.getMonth() &&
    dari.getFullYear() === sampai.getFullYear()
  ) {
    return `${dari.getDate()}–${teksSampai}`;
  }
  return `${dari.toLocaleDateString("id-ID", opsi)} – ${teksSampai}`;
}

// Periode tanpa tahun: "2026-11-30" dan "2026-12-05" -> "30 Nov – 5 Des"
export function periodeSingkat(mulai, selesai) {
  if (!mulai) return "-";
  const a = new Date(String(mulai).slice(0, 10) + "T00:00:00");
  const b = selesai ? new Date(String(selesai).slice(0, 10) + "T00:00:00") : a;
  const bln = (d) => d.toLocaleDateString("id-ID", { month: "short" });
  const awal =
    a.getMonth() === b.getMonth()
      ? `${a.getDate()}`
      : `${a.getDate()} ${bln(a)}`;
  return `${awal} – ${b.getDate()} ${bln(b)}`;
}

// Angka apa adanya tanpa titik ribuan, kosong jadi 0: 12500 -> "12500"
export function formatAngka(n) {
  return String(Number(n || 0));
}
