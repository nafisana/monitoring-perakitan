// Semua panggilan ke backend dikumpulkan di sini.
// Selama menunggu jawaban, lingkaran loading tampil di tengah layar (utils/memuat.js).
// GET = mengambil data, jadi isi halaman disembunyikan dulu sampai datanya siap.
import { mulaiMemuat, selesaiMemuat } from "./utils/memuat.js";

// body boleh objek biasa (dikirim sebagai JSON) atau FormData (untuk upload gambar)
async function request(url, method = "GET", body) {
  const opsi = { method };
  if (body instanceof FormData) {
    opsi.body = body;
  } else if (body) {
    opsi.headers = { "Content-Type": "application/json" };
    opsi.body = JSON.stringify(body);
  }

  const ambilData = method === "GET";
  mulaiMemuat(ambilData);
  try {
    const res = await fetch(url, opsi);
    const data = await res.json();
    if (!res.ok) throw new Error(data.pesan || "Terjadi kesalahan");
    return data;
  } finally {
    selesaiMemuat(ambilData);
  }
}

export const API = {
  get: (url) => request(url),
  post: (url, body) => request(url, "POST", body),
  put: (url, body) => request(url, "PUT", body),
  hapus: (url) => request(url, "DELETE"),
};
