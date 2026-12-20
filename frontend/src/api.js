// Semua panggilan ke backend dikumpulkan di sini
async function request(url, method = "GET", body) {
  const opsi = { method, headers: { "Content-Type": "application/json" } };
  if (body) opsi.body = JSON.stringify(body);

  const res = await fetch(url, opsi);
  const data = await res.json();
  if (!res.ok) throw new Error(data.pesan || "Terjadi kesalahan");
  return data;
}

export const API = {
  get: (url) => request(url),
  post: (url, body) => request(url, "POST", body),
  put: (url, body) => request(url, "PUT", body),
  hapus: (url) => request(url, "DELETE"),
};
