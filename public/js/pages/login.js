// Halaman Login
// Simpan di: public/js/pages/login.js
const formLogin = document.getElementById("form-login");
const pesanLogin = document.getElementById("pesan-login");
const tombolMasuk = document.getElementById("tombol-masuk");

// Halaman tujuan setelah login sesuai peran
const HALAMAN_AWAL = {
  admin: "/",
  marketing: "/pages/form-estimasi.html",
  perakitan: "/pages/perakitan.html",
  mesin: "/",
};

formLogin.addEventListener("submit", async (event) => {
  event.preventDefault();
  pesanLogin.hidden = true;
  tombolMasuk.disabled = true;
  tombolMasuk.textContent = "Memeriksa...";

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: document.getElementById("username").value.trim(),
        password: document.getElementById("password").value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.pesan || "Gagal masuk");

    // Kalau sebelumnya dilempar dari halaman lain, kembali ke sana
    const kembali = new URLSearchParams(location.search).get("kembali");
    location.href = kembali || HALAMAN_AWAL[data.user.peran] || "/";
  } catch (err) {
    pesanLogin.textContent = err.message;
    pesanLogin.hidden = false;
    tombolMasuk.disabled = false;
    tombolMasuk.textContent = "Masuk";
  }
});
