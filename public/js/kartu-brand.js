// Kartu brand: dipakai halaman Perakitan & Form Estimasi
// Halaman tujuan diambil dari HTML: <div id="daftar-brand" data-tujuan="/pages/....html">
const wadahBrand = document.getElementById("daftar-brand");
const TUJUAN = wadahBrand.dataset.tujuan;
const inputCariBrand = document.getElementById("cari-brand");

let semuaBrand = [];

async function muatBrand() {
  try {
    semuaBrand = await API.get("/api/brand");
    semuaBrand.sort((a, b) => a.nama_brand.localeCompare(b.nama_brand));
    tampilkanBrand();
  } catch (err) {
    tampilkanPesan("pesan", err.message, "error");
  }
}

function tampilkanBrand() {
  const kataCari = inputCariBrand.value.trim().toUpperCase();
  const hasil = semuaBrand.filter((b) =>
    b.nama_brand.toUpperCase().includes(kataCari),
  );

  wadahBrand.innerHTML = "";
  document.getElementById("jumlah-brand").textContent = `${hasil.length} brand`;

  if (hasil.length === 0) {
    const kosong = document.createElement("p");
    kosong.className = "kosong-brand";
    kosong.textContent = "Brand tidak ditemukan";
    wadahBrand.appendChild(kosong);
    return;
  }

  hasil.forEach((b) => {
    // Kartu = link ke halaman tujuan, id brand dibawa lewat alamat (?brand=)
    const kartu = document.createElement("a");
    kartu.className = "kartu-brand";
    kartu.href = `${TUJUAN}?brand=${b.id}`;

    const nama = document.createElement("div");
    nama.className = "nama-brand";
    nama.textContent = b.nama_brand;

    kartu.appendChild(nama);
    wadahBrand.appendChild(kartu);
  });
}

inputCariBrand.addEventListener("input", tampilkanBrand);
muatBrand();
