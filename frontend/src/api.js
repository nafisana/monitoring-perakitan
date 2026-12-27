// Semua panggilan ke backend dikumpulkan di sini.
// Selama menunggu jawaban, lingkaran loading tampil di tengah layar (utils/memuat.js).
// Kecuali diam = true: dikirim di belakang layar (isi angka estimasi di Marketing).
import { mulaiMemuat, selesaiMemuat } from "./utils/memuat.js";

const PESAN_SERVER_MATI =
  "Server tidak merespons. Coba lagi sebentar, atau hubungi admin.";

// Kirim permintaan lalu baca jawabannya. Jawaban kosong / bukan JSON = server mati
export async function ambilJawaban(url, opsi) {
  const res = await fetch(url, opsi).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!data) throw new Error(PESAN_SERVER_MATI);
  if (!res.ok) throw new Error(data.pesan || "Terjadi kesalahan");
  return data;
}

// body boleh objek biasa (dikirim sebagai JSON) atau FormData (untuk upload gambar)
async function request(url, method = "GET", body, diam = false) {
  const opsi = { method };
  if (body instanceof FormData) {
    opsi.body = body;
  } else if (body) {
    opsi.headers = { "Content-Type": "application/json" };
    opsi.body = JSON.stringify(body);
  }

  if (diam) return ambilJawaban(url, opsi);

  mulaiMemuat();
  try {
    return await ambilJawaban(url, opsi);
  } finally {
    selesaiMemuat();
  }
}

export const API = {
  get: (url, diam) => request(url, "GET", undefined, diam),
  post: (url, body, diam) => request(url, "POST", body, diam),
  put: (url, body, diam) => request(url, "PUT", body, diam),
  hapus: (url, diam) => request(url, "DELETE", undefined, diam),
};
