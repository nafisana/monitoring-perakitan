// Semua panggilan ke backend dikumpulkan di sini.
// Kalau alamat API berubah, cukup ubah file ini.
const API = {
  async request(url, method = "GET", body) {
    const opsi = { method, headers: { "Content-Type": "application/json" } };
    if (body) opsi.body = JSON.stringify(body);

    const res = await fetch(url, opsi);
    const data = await res.json();
    if (!res.ok) throw new Error(data.pesan || "Terjadi kesalahan");
    return data;
  },

  get(url) {
    return this.request(url);
  },
  post(url, body) {
    return this.request(url, "POST", body);
  },
  put(url, body) {
    return this.request(url, "PUT", body);
  },
  hapus(url) {
    return this.request(url, "DELETE");
  },
};
