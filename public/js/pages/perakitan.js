// Halaman Perakitan: satu kartu per brand
const URL_BRAND = "/api/brand";

let semuaBrand = [];
const inputCari = document.getElementById("cari-brand");

async function muatBrand() {
  try {
    semuaBrand = await API.get(URL_BRAND);
    semuaBrand.sort((a, b) => a.nama_brand.localeCompare(b.nama_brand));
    tampilkanBrand();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

function tampilkanBrand() {
  const kataCari = inputCari.value.trim().toUpperCase();
  const hasil = semuaBrand.filter((b) =>
    b.nama_brand.toUpperCase().includes(kataCari),
  );

  const wadah = document.getElementById("daftar-brand");
  wadah.innerHTML = "";
  document.getElementById("jumlah-brand").textContent = `${hasil.length} brand`;

  if (hasil.length === 0) {
    const kosong = document.createElement("p");
    kosong.className = "kosong-brand";
    kosong.textContent = "Brand tidak ditemukan";
    wadah.appendChild(kosong);
    return;
  }

  hasil.forEach((b) => {
    // Kartu = link ke halaman brand, id brand dibawa lewat alamat (?brand=)
    const kartu = document.createElement("a");
    kartu.className = "kartu-brand";
    kartu.href = `/pages/perakitan-brand.html?brand=${b.id}`;

    const nama = document.createElement("div");
    nama.className = "nama-brand";
    nama.textContent = b.nama_brand;

    kartu.appendChild(nama);
    wadah.appendChild(kartu);
  });
}

inputCari.addEventListener("input", tampilkanBrand);
muatBrand();
