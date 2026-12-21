<!-- Halaman Produk + Komposisi: daftar kartu, lalu form satu halaman penuh -->
<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import KotakSpek from "../../components/KotakSpek.vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";

const URL_PRODUK = "/api/produk";
const URL_KOMPOSISI = "/api/komposisi";
const URL_BRAND = "/api/brand";
const URL_ITEM = "/api/items";
const URL_SPAREPART = "/api/sparepart";
const URL_KOMPOSISI_SPAREPART = "/api/komposisi-sparepart";

const semuaProduk = ref([]);
const semuaBrand = ref([]);
const semuaItem = ref([]);
const semuaSparepart = ref([]);
const komposisiPerProduk = ref({}); // { produk_id: [baris komposisi] }
const sparepartPerProduk = ref({}); // { produk_id: [baris sparepart] }
const kataCari = ref("");
const filterBrand = ref("");

// Form tambah / ubah
const tampilForm = ref(false);
const produkDiubah = ref(null); // null = tambah, berisi produk = ubah
const isian = ref({});
const barisKomposisi = ref([]); // isi daftar item di form
let komposisiAwal = []; // komposisi sebelum diubah (untuk dibandingkan)
const cariItem = ref("");
const inputCariItem = ref(null);
const hasilTerbuka = ref(false); // hasil cari casing yang melayang
const hasilAktif = ref(-1); // baris hasil yang disorot dengan panah
const casingDipilih = ref(null); // casing yang panel warnanya terbuka
const barisSparepart = ref([]); // isi daftar sparepart di form
let sparepartAwal = []; // sparepart sebelum diubah (untuk dibandingkan)
const cariSparepart = ref("");
const inputCariSparepart = ref(null);
const hasilSparepartTerbuka = ref(false);
const hasilSparepartAktif = ref(-1);

// ========== AMBIL DATA ==========
async function muatData() {
  try {
    const [produk, brand, item, sparepart, semuaKomposisiSparepart] =
      await Promise.all([
        API.get(URL_PRODUK),
        API.get(URL_BRAND),
        API.get(URL_ITEM),
        API.get(URL_SPAREPART),
        API.get(URL_KOMPOSISI_SPAREPART),
      ]);
    // Ambil komposisi setiap produk
    const daftarKomposisi = await Promise.all(
      produk.map((p) => API.get(`${URL_KOMPOSISI}/produk/${p.id}`)),
    );
    const peta = {};
    produk.forEach((p, i) => (peta[p.id] = daftarKomposisi[i]));
    // Sparepart dikelompokkan per produk
    const petaSparepart = {};
    semuaKomposisiSparepart.forEach((k) => {
      (petaSparepart[k.produk_id] ||= []).push(k);
    });

    semuaProduk.value = produk;
    semuaBrand.value = brand;
    semuaItem.value = item;
    semuaSparepart.value = sparepart;
    komposisiPerProduk.value = peta;
    sparepartPerProduk.value = petaSparepart;
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Urutkan daftar item A–Z berdasarkan nama item
function urutAbjad(daftar) {
  return daftar.sort((a, b) => a.nama_item.localeCompare(b.nama_item, "id"));
}

function komposisiProduk(p) {
  return urutAbjad([...(komposisiPerProduk.value[p.id] || [])]);
}

function sparepartProduk(p) {
  return sparepartPerProduk.value[p.id] || [];
}

// "BAUT M5" + ukuran "5 MM" -> "BAUT M5 · 5 MM"
function namaSparepart(s) {
  return s.ukuran ? `${s.nama_barang} · ${s.ukuran}` : s.nama_barang;
}

// Urutkan daftar sparepart A–Z berdasarkan nama barang
function urutAbjadSparepart(daftar) {
  return daftar.sort((a, b) =>
    a.nama_barang.localeCompare(b.nama_barang, "id"),
  );
}

const hasil = computed(() => {
  const kata = kataCari.value.trim().toUpperCase();
  return semuaProduk.value.filter((p) => {
    if (filterBrand.value && p.brand_id !== Number(filterBrand.value))
      return false;
    const kodeItem = (komposisiPerProduk.value[p.id] || [])
      .map((k) => `${k.kode_item} ${k.nama_item}`)
      .concat(sparepartProduk(p).map((k) => `${k.kode} ${k.nama_barang}`))
      .join(" ");
    return `${p.kode_produk || ""} ${p.nama_produk} ${kodeItem}`
      .toUpperCase()
      .includes(kata);
  });
});

// ========== FORM TAMBAH / UBAH PRODUK ==========
function bukaForm(p = null) {
  produkDiubah.value = p;
  isian.value = {
    brand_id: p ? String(p.brand_id) : filterBrand.value,
    kode_produk: p ? p.kode_produk || "" : "",
    nama_produk: p ? p.nama_produk : "",
    isi_karton: p ? (p.isi_karton ?? "") : "",
  };
  cariItem.value = "";
  hasilTerbuka.value = false;
  casingDipilih.value = null;

  // Salin komposisi lama ke daftar di form
  komposisiAwal = p ? komposisiPerProduk.value[p.id] || [] : [];
  barisKomposisi.value = urutAbjad(komposisiAwal.map((k) => ({ ...k })));
  sparepartAwal = p ? sparepartProduk(p) : [];
  barisSparepart.value = sparepartAwal.map((k) => ({ ...k }));
  cariSparepart.value = "";
  hasilSparepartTerbuka.value = false;

  tampilForm.value = true;
  window.scrollTo(0, 0);
}

function tutupForm() {
  tampilForm.value = false;
  window.scrollTo(0, 0);
}

// Item dikelompokkan per casing, jadi yang muncul di hasil cari adalah casing-nya
const semuaCasing = computed(() => {
  const peta = {};
  semuaItem.value.forEach((i) => {
    if (!peta[i.casing_id]) {
      peta[i.casing_id] = {
        casing_id: i.casing_id,
        no_seri: i.no_seri,
        nama_casing: i.nama_casing,
        items: [],
      };
    }
    peta[i.casing_id].items.push(i);
  });
  return Object.values(peta);
});

const hasilCasing = computed(() => {
  const kata = cariItem.value.trim().toUpperCase();
  if (!kata || !hasilTerbuka.value) return null;
  return semuaCasing.value
    .filter((c) => {
      const kodeItem = c.items.map((i) => i.kode_item).join(" ");
      return `${c.no_seri || ""} ${c.nama_casing} ${kodeItem}`
        .toUpperCase()
        .includes(kata);
    })
    .slice(0, 8);
});

function ketikCariItem() {
  hasilTerbuka.value = true;
  hasilAktif.value = -1;
}

// Panah bawah/atas = pindah pilihan, Enter = pilih yang disorot (default paling atas)
function tombolCariItem(e) {
  const daftar = hasilCasing.value || [];
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    if (daftar.length === 0) return;
    e.preventDefault();
    let baru =
      e.key === "ArrowDown" ? hasilAktif.value + 1 : hasilAktif.value - 1;
    if (baru < 0) baru = daftar.length - 1;
    if (baru >= daftar.length) baru = 0;
    hasilAktif.value = baru;
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault(); // jangan sampai form tersimpan
    const dipilih = daftar[hasilAktif.value] || daftar[0];
    if (dipilih) pilihCasing(dipilih);
  }
}

function pilihCasing(c) {
  cariItem.value = "";
  hasilTerbuka.value = false;
  // Casing dengan satu warna saja: langsung masuk daftar, tanpa kotak warna
  if (c.items.length === 1) {
    const item = c.items[0];
    casingDipilih.value = null;
    if (!barisKomposisi.value.some((b) => b.item_id === item.id))
      tambahBaris(item);
  } else {
    casingDipilih.value = c;
  }
  // Kursor kembali ke kotak cari casing (qty diisi belakangan)
  inputCariItem.value.focus();
}

function tutupPanelWarna() {
  casingDipilih.value = null;
  inputCariItem.value.focus();
}

function sudahDipilih(itemId) {
  return barisKomposisi.value.some((b) => b.item_id === itemId);
}

function centangWarna(i, dicentang) {
  if (dicentang) tambahBaris(i);
  else hapusBaris(i.id);
}

// Tambah satu warna ke daftar komposisi, lalu urutkan abjad nama item
function tambahBaris(i) {
  barisKomposisi.value.push({
    item_id: i.id,
    kode_item: i.kode_item,
    nama_item: i.nama_item,
    qty_per_karton: "",
  });
  urutAbjad(barisKomposisi.value);
}

function hapusBaris(itemId) {
  barisKomposisi.value = barisKomposisi.value.filter(
    (b) => b.item_id !== itemId,
  );
}

// Enter / panah bawah = kotak qty di bawahnya, panah atas = di atasnya
function pindahQty(e) {
  let arah = 0;
  if (e.key === "Enter" || e.key === "ArrowDown") arah = 1;
  if (e.key === "ArrowUp") arah = -1;
  if (arah === 0) return;
  e.preventDefault();
  // Hanya kotak qty di daftar yang sama (casing atau sparepart)
  const semuaQty = [
    ...e.target.closest(".daftar-komposisi").querySelectorAll(".input-qty"),
  ];
  const tujuan = semuaQty[semuaQty.indexOf(e.target) + arah];
  if (tujuan) {
    tujuan.focus();
    tujuan.select(); // isi lama langsung terseleksi, tinggal ketik
  }
}

// ========== SPAREPART DI FORM ==========
const hasilSparepart = computed(() => {
  const kata = cariSparepart.value.trim().toUpperCase();
  if (!kata || !hasilSparepartTerbuka.value) return null;
  return semuaSparepart.value
    .filter((s) => `${s.kode} ${s.nama_barang}`.toUpperCase().includes(kata))
    .slice(0, 8);
});

function ketikCariSparepart() {
  hasilSparepartTerbuka.value = true;
  hasilSparepartAktif.value = -1;
}

// Panah bawah/atas = pindah pilihan, Enter = pilih yang disorot (default paling atas)
function tombolCariSparepart(e) {
  const daftar = hasilSparepart.value || [];
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    if (daftar.length === 0) return;
    e.preventDefault();
    let baru =
      e.key === "ArrowDown"
        ? hasilSparepartAktif.value + 1
        : hasilSparepartAktif.value - 1;
    if (baru < 0) baru = daftar.length - 1;
    if (baru >= daftar.length) baru = 0;
    hasilSparepartAktif.value = baru;
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault(); // jangan sampai form tersimpan
    const dipilih = daftar[hasilSparepartAktif.value] || daftar[0];
    if (dipilih) pilihSparepart(dipilih);
  }
}

function pilihSparepart(s) {
  cariSparepart.value = "";
  hasilSparepartTerbuka.value = false;
  if (!barisSparepart.value.some((b) => b.sparepart_id === s.id)) {
    barisSparepart.value.push({
      sparepart_id: s.id,
      kode: s.kode,
      nama_barang: s.nama_barang,
      ukuran: s.ukuran,
      qty_per_karton: "",
    });
    urutAbjadSparepart(barisSparepart.value);
  }
  // Kursor kembali ke kotak cari sparepart (qty diisi belakangan)
  inputCariSparepart.value.focus();
}

function hapusBarisSparepart(sparepartId) {
  barisSparepart.value = barisSparepart.value.filter(
    (b) => b.sparepart_id !== sparepartId,
  );
}

// Klik di luar kotak cari -> tutup hasil cari yang melayang
function klikForm(e) {
  if (!e.target.closest(".pemilih-item")) {
    hasilTerbuka.value = false;
    hasilSparepartTerbuka.value = false;
  }
}

// ========== SIMPAN ==========
async function simpanProduk() {
  if (barisKomposisi.value.length === 0) {
    tampilkanPesan("Tambahkan minimal satu casing", "error");
    return;
  }
  const data = {
    brand_id: Number(isian.value.brand_id),
    kode_produk: isian.value.kode_produk.trim().toUpperCase(),
    nama_produk: isian.value.nama_produk.trim().toUpperCase(),
    isi_karton: Number(isian.value.isi_karton),
  };

  try {
    // a. Simpan data produk
    let produkId;
    if (produkDiubah.value) {
      produkId = produkDiubah.value.id;
      await API.put(`${URL_PRODUK}/${produkId}`, data);
    } else {
      const baru = await API.post(URL_PRODUK, data);
      produkId = baru.id;
    }

    // b. Komposisi yang dihapus dari daftar
    const idMasih = barisKomposisi.value.filter((b) => b.id).map((b) => b.id);
    for (const lama of komposisiAwal) {
      if (!idMasih.includes(lama.id))
        await API.hapus(`${URL_KOMPOSISI}/${lama.id}`);
    }

    // c. Komposisi baru dan yang qty-nya berubah
    for (const b of barisKomposisi.value) {
      const qty = Number(b.qty_per_karton);
      if (!b.id) {
        await API.post(URL_KOMPOSISI, {
          produk_id: produkId,
          item_id: b.item_id,
          qty_per_karton: qty,
        });
      } else {
        const lama = komposisiAwal.find((k) => k.id === b.id);
        if (Number(lama.qty_per_karton) !== qty) {
          await API.put(`${URL_KOMPOSISI}/${b.id}`, { qty_per_karton: qty });
        }
      }
    }

    // d. Sparepart: yang dihapus, yang baru, dan yang qty-nya berubah
    const idSparepartMasih = barisSparepart.value
      .filter((b) => b.id)
      .map((b) => b.id);
    for (const lama of sparepartAwal) {
      if (!idSparepartMasih.includes(lama.id))
        await API.hapus(`${URL_KOMPOSISI_SPAREPART}/${lama.id}`);
    }
    for (const b of barisSparepart.value) {
      const qty = Number(b.qty_per_karton);
      if (!b.id) {
        await API.post(URL_KOMPOSISI_SPAREPART, {
          produk_id: produkId,
          sparepart_id: b.sparepart_id,
          qty_per_karton: qty,
        });
      } else {
        const lama = sparepartAwal.find((k) => k.id === b.id);
        if (Number(lama.qty_per_karton) !== qty) {
          await API.put(`${URL_KOMPOSISI_SPAREPART}/${b.id}`, {
            qty_per_karton: qty,
          });
        }
      }
    }

    tutupForm();
    tampilkanPesan(
      produkDiubah.value
        ? "Produk berhasil diubah"
        : "Produk berhasil ditambahkan",
    );
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
    muatData();
  }
}

// ========== HAPUS ==========
async function hapusProduk(p) {
  if (
    !(await konfirmasi(
      `Hapus produk "${p.nama_produk}" beserta casing dan sparepartnya?`,
    ))
  )
    return;
  try {
    for (const k of komposisiPerProduk.value[p.id] || []) {
      await API.hapus(`${URL_KOMPOSISI}/${k.id}`);
    }
    // Sparepart produk ikut terhapus otomatis di database
    await API.hapus(`${URL_PRODUK}/${p.id}`);
    tampilkanPesan("Produk berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
    muatData();
  }
}

onMounted(muatData);
</script>

<template>
  <NavAtas />
  <main class="lebar">
    <!-- ===== Tampilan 1: daftar produk ===== -->
    <div id="produk-daftar" class="kartu" :hidden="tampilForm">
      <div class="kepala-daftar">
        <h1>Produk</h1>
        <span class="info-jumlah">{{ semuaProduk.length }} produk</span>
        <button @click="bukaForm()">+ Tambah Produk</button>
      </div>

      <div class="baris-filter">
        <select id="filter-brand" v-model="filterBrand">
          <option value="">Semua brand</option>
          <option v-for="b in semuaBrand" :key="b.id" :value="String(b.id)">
            {{ b.nama_brand }}
          </option>
        </select>
        <input
          id="cari-produk"
          v-model="kataCari"
          type="search"
          class="input-cari"
          placeholder="Cari kode produk, nama produk, atau kode item..."
        />
      </div>

      <div id="daftar-produk">
        <p v-if="hasil.length === 0" class="kosong">Produk tidak ditemukan</p>
        <div v-for="p in hasil" :key="p.id" class="kartu-data">
          <div class="kepala-kartu">
            <div>
              <div class="subjudul-kartu">
                {{ p.kode_produk || "Tanpa kode produk" }}
              </div>
              <div class="judul-kartu">{{ p.nama_produk }}</div>
            </div>
            <div class="aksi-kartu">
              <button type="button" @click="bukaForm(p)">Ubah</button
              ><button type="button" class="tolak" @click="hapusProduk(p)">
                Hapus
              </button>
            </div>
          </div>

          <div class="spek-grid">
            <KotakSpek label="Brand" :nilai="p.nama_brand" />
            <KotakSpek label="Isi karton" :nilai="p.isi_karton" />
            <KotakSpek
              label="Jumlah casing"
              :nilai="komposisiProduk(p).length"
            />
            <KotakSpek
              label="Jumlah sparepart"
              :nilai="sparepartProduk(p).length"
            />
          </div>

          <!-- Casing di kiri, sparepart di kanan -->
          <div class="bagian-item dua-kolom">
            <div>
              <div class="kepala-item">Casing</div>
              <div class="gulir-tabel">
                <table class="tabel-item">
                  <thead>
                    <tr>
                      <th>Kode item</th>
                      <th>Nama item</th>
                      <th>Qty / karton</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="komposisiProduk(p).length === 0">
                      <td colspan="3" class="kosong">
                        Belum ada casing. Klik Ubah untuk menambahkan.
                      </td>
                    </tr>
                    <tr v-for="k in komposisiProduk(p)" :key="k.id">
                      <td class="kode-item">{{ k.kode_item }}</td>
                      <td>{{ k.nama_item }}</td>
                      <td>{{ k.qty_per_karton }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <div class="kepala-item">Sparepart</div>
              <div class="gulir-tabel">
                <table class="tabel-item">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama barang</th>
                      <th>Qty / karton</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="sparepartProduk(p).length === 0">
                      <td colspan="3" class="kosong">Belum ada sparepart.</td>
                    </tr>
                    <tr v-for="k in sparepartProduk(p)" :key="k.id">
                      <td class="kode-item">{{ k.kode }}</td>
                      <td>{{ namaSparepart(k) }}</td>
                      <td>{{ k.qty_per_karton }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== Tampilan 2: tambah / ubah produk (satu halaman penuh) ===== -->
    <form
      id="form-produk"
      class="kartu"
      :hidden="!tampilForm"
      @submit.prevent="simpanProduk"
      @click="klikForm"
    >
      <!-- Bar atas: link Kembali, judul, tombol Simpan -->
      <div class="bar-form">
        <button
          id="tombol-kembali"
          type="button"
          class="link-kembali"
          @click="tutupForm"
        >
          &lsaquo; Kembali ke daftar produk
        </button>
        <div class="kepala-daftar">
          <h1>{{ produkDiubah ? "Ubah Produk" : "Tambah Produk Baru" }}</h1>
          <button type="submit" class="tombol-simpan">Simpan</button>
        </div>
      </div>

      <!-- Data produk + kotak cari: tetap terlihat saat digulir -->
      <div class="isian-tetap">
        <div class="baris-isian">
          <div class="field isian-brand">
            <label for="brand">Brand *</label>
            <select id="brand" v-model="isian.brand_id" required>
              <option value="">Pilih brand</option>
              <option v-for="b in semuaBrand" :key="b.id" :value="String(b.id)">
                {{ b.nama_brand }}
              </option>
            </select>
          </div>
          <div class="field isian-kode">
            <label for="kode-produk">Kode produk *</label>
            <input
              id="kode-produk"
              v-model="isian.kode_produk"
              type="text"
              placeholder="Contoh: JSP T-74"
              required
            />
          </div>
          <div class="field isian-nama">
            <label for="nama-produk">Nama produk *</label>
            <input
              id="nama-produk"
              v-model="isian.nama_produk"
              type="text"
              placeholder="Contoh: MINI TRUCK OLENG"
              required
            />
          </div>
          <div class="field isian-karton">
            <label for="isi-karton">Isi karton (pcs) *</label>
            <input
              id="isi-karton"
              v-model="isian.isi_karton"
              type="number"
              min="1"
              placeholder="37"
              required
            />
          </div>
        </div>

        <hr />

        <!-- Cari casing di kiri, cari sparepart di kanan -->
        <div class="dua-kolom">
          <!-- Casing: cari casing -> centang warnanya -> isi qty per karton -->
          <div class="field">
            <label for="cari-item">Casing *</label>
            <div class="pemilih-item">
              <input
                id="cari-item"
                ref="inputCariItem"
                v-model="cariItem"
                type="search"
                placeholder="Ketik no seri, nama casing, atau kode item..."
                autocomplete="off"
                @input="ketikCariItem"
                @keydown="tombolCariItem"
              />
              <!-- Hasil cari casing melayang di bawah kotak -->
              <div id="hasil-item" class="hasil-cari hasil-melayang">
                <template v-if="hasilCasing">
                  <div v-if="hasilCasing.length === 0" class="hasil-kosong">
                    Casing tidak ditemukan
                  </div>
                  <div
                    v-for="(c, i) in hasilCasing"
                    :key="c.casing_id"
                    :class="['hasil-baris', { aktif: i === hasilAktif }]"
                    @click="pilihCasing(c)"
                  >
                    <strong>{{ c.no_seri || "-" }}</strong
                    ><span>{{ c.nama_casing }}</span
                    ><span class="jumlah-warna"
                      >{{ c.items.length }} warna</span
                    >
                  </div>
                </template>
              </div>
            </div>

            <!-- Pilihan warna dari casing yang dipilih -->
            <div id="panel-warna" class="panel-warna" :hidden="!casingDipilih">
              <div class="kepala-panel-warna">
                <div>
                  <span class="panel-no-seri">{{
                    casingDipilih ? casingDipilih.no_seri || "" : ""
                  }}</span
                  >{{ " "
                  }}<span class="panel-nama-casing">{{
                    casingDipilih ? casingDipilih.nama_casing : ""
                  }}</span>
                </div>
                <button
                  id="tutup-panel-warna"
                  type="button"
                  class="sekunder"
                  @click="tutupPanelWarna"
                >
                  Selesai
                </button>
              </div>
              <div class="petunjuk-warna">
                Centang warna yang dipakai produk ini
              </div>
              <div id="daftar-warna" class="grid-warna">
                <template v-if="casingDipilih">
                  <label
                    v-for="i in casingDipilih.items"
                    :key="i.id"
                    :class="['pilihan-warna', { terpilih: sudahDipilih(i.id) }]"
                    ><input
                      type="checkbox"
                      :checked="sudahDipilih(i.id)"
                      @change="centangWarna(i, $event.target.checked)"
                    /><span class="teks-warna"
                      ><span class="nama-warna">{{ i.warna }}</span
                      ><span class="kode-warna">{{ i.kode_item }}</span></span
                    ></label
                  >
                </template>
              </div>
            </div>
          </div>
          <!-- Sparepart: cari -> isi qty per karton -->
          <div class="field">
            <label for="cari-sparepart">Sparepart</label>
            <div class="pemilih-item">
              <input
                id="cari-sparepart"
                ref="inputCariSparepart"
                v-model="cariSparepart"
                type="search"
                placeholder="Ketik kode atau nama sparepart..."
                autocomplete="off"
                @input="ketikCariSparepart"
                @keydown="tombolCariSparepart"
              />
              <!-- Hasil cari sparepart melayang di bawah kotak -->
              <div class="hasil-cari hasil-melayang">
                <template v-if="hasilSparepart">
                  <div v-if="hasilSparepart.length === 0" class="hasil-kosong">
                    Sparepart tidak ditemukan
                  </div>
                  <div
                    v-for="(sp, i) in hasilSparepart"
                    :key="sp.id"
                    :class="[
                      'hasil-baris',
                      { aktif: i === hasilSparepartAktif },
                    ]"
                    @click="pilihSparepart(sp)"
                  >
                    <strong>{{ sp.kode }}</strong
                    ><span>{{ sp.nama_barang }}</span
                    ><span class="jumlah-warna">{{ sp.ukuran || "-" }}</span>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Daftar casing di kiri, daftar sparepart di kanan -->
      <div class="dua-kolom daftar-dua">
        <div class="field">
          <!-- Daftar item yang sudah dipilih, tersembunyi selama belum ada item -->
          <div
            id="komposisi-terpilih"
            class="daftar-komposisi"
            :hidden="barisKomposisi.length === 0"
          >
            <template v-if="barisKomposisi.length > 0">
              <div class="baris-komposisi judul">
                <span>Kode item</span><span>Nama item</span
                ><span>Qty / karton</span><span></span>
              </div>
              <div
                v-for="b in barisKomposisi"
                :key="b.item_id"
                class="baris-komposisi"
              >
                <span class="kode-item">{{ b.kode_item }}</span
                ><span class="nama-item">{{ b.nama_item }}</span
                ><span
                  ><input
                    v-model="b.qty_per_karton"
                    type="number"
                    min="1"
                    required
                    class="input-qty"
                    @keydown="pindahQty" /></span
                ><button
                  type="button"
                  title="Hapus item"
                  @click="hapusBaris(b.item_id)"
                >
                  ×
                </button>
              </div>
            </template>
          </div>
        </div>
        <div class="field">
          <!-- Daftar sparepart yang sudah dipilih -->
          <div class="daftar-komposisi" :hidden="barisSparepart.length === 0">
            <template v-if="barisSparepart.length > 0">
              <div class="baris-komposisi judul">
                <span>Kode</span><span>Nama barang</span
                ><span>Qty / karton</span><span></span>
              </div>
              <div
                v-for="b in barisSparepart"
                :key="b.sparepart_id"
                class="baris-komposisi"
              >
                <span class="kode-item">{{ b.kode }}</span
                ><span class="nama-item">{{ namaSparepart(b) }}</span
                ><span
                  ><input
                    v-model="b.qty_per_karton"
                    type="number"
                    min="1"
                    required
                    class="input-qty"
                    @keydown="pindahQty" /></span
                ><button
                  type="button"
                  title="Hapus sparepart"
                  @click="hapusBarisSparepart(b.sparepart_id)"
                >
                  ×
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </form>
  </main>
</template>
