<!-- Halaman Sparepart: kartu bergambar, filter brand, cari, tambah, ubah, hapus -->
<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import IkonGambar from "../../components/IkonGambar.vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";
import { pakaiMenuKartu } from "../../utils/menu.js";

const URL_SPAREPART = "/api/sparepart";
const URL_BRAND = "/api/brand";
const MAKS_GAMBAR = 2 * 1024 * 1024; // 2 MB, sama dengan batas di backend

const semuaSparepart = ref([]);
const semuaBrand = ref([]);
const sparepartBrand = ref([]); // pasangan { sparepart_id, brand_id } dari komposisi produk
const filterBrand = ref("");
const kataCari = ref("");
const sparepartDiubah = ref(null); // null = tambah, berisi data = ubah
const isian = ref({ kode: "", nama_barang: "", ukuran: "" });
const fileGambarBaru = ref(null); // file gambar yang baru dipilih
const gambarDihapus = ref(false); // true = gambar lama mau dihapus
const modal = ref(null);
const form = ref(null);
const inputKode = ref(null);
const inputFile = ref(null);
const { menuTerbuka, bukaTutupMenu, tutupSemuaMenu } = pakaiMenuKartu();

// Apakah sparepart ini dipakai di produk milik brand tersebut?
// (sparepart dipakai bersama antar brand, jadi dilihat dari komposisi produk)
function sparepartDipakaiBrand(sparepartId, brandId) {
  return sparepartBrand.value.some(
    (x) => x.sparepart_id === sparepartId && x.brand_id === Number(brandId),
  );
}

const hasil = computed(() => {
  const kata = kataCari.value.trim().toUpperCase();
  return semuaSparepart.value.filter((s) => {
    if (filterBrand.value && !sparepartDipakaiBrand(s.id, filterBrand.value))
      return false;
    return `${s.kode} ${s.nama_barang} ${s.ukuran || ""}`
      .toUpperCase()
      .includes(kata);
  });
});

// Pratinjau gambar di pop up: file baru > gambar lama > kosong
const alamatPratinjau = computed(() => {
  if (fileGambarBaru.value) return URL.createObjectURL(fileGambarBaru.value);
  if (sparepartDiubah.value && !gambarDihapus.value)
    return sparepartDiubah.value.gambar;
  return null;
});

async function muatData() {
  try {
    const [sparepart, brand, pasangan] = await Promise.all([
      API.get(URL_SPAREPART),
      API.get(URL_BRAND),
      API.get(`${URL_SPAREPART}/brand`),
    ]);
    semuaSparepart.value = sparepart;
    semuaBrand.value = brand;
    sparepartBrand.value = pasangan;
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== POP UP TAMBAH / UBAH ==========
async function bukaModal(s = null) {
  tutupSemuaMenu();
  sparepartDiubah.value = s;
  fileGambarBaru.value = null;
  gambarDihapus.value = false;
  inputFile.value.value = "";
  isian.value = {
    kode: s ? s.kode : "",
    nama_barang: s ? s.nama_barang : "",
    ukuran: s ? s.ukuran || "" : "",
  };
  modal.value.showModal();
  await nextTick();
  inputKode.value.focus();
}

function pilihGambar() {
  const file = inputFile.value.files[0];
  if (!file) return;
  if (file.size > MAKS_GAMBAR) {
    inputFile.value.value = "";
    tampilkanPesan("Ukuran gambar maksimal 2 MB", "error");
    return;
  }
  fileGambarBaru.value = file;
  gambarDihapus.value = false;
}

function hapusGambar() {
  fileGambarBaru.value = null;
  inputFile.value.value = "";
  gambarDihapus.value = true;
}

// Enter = pindah ke kolom berikutnya. Di kolom terakhir, Enter = simpan
function enterPindahKolom(e) {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
  e.preventDefault();
  const kolom = [...form.value.querySelectorAll("input[type='text']")];
  const berikutnya = kolom[kolom.indexOf(e.target) + 1];
  if (berikutnya) {
    berikutnya.focus();
    berikutnya.select();
  } else {
    form.value.requestSubmit();
  }
}

// ========== SIMPAN ==========
// Data dikirim sebagai FormData (bukan JSON) karena ada file gambar
async function simpanSparepart() {
  const fd = new FormData();
  fd.append("kode", isian.value.kode.trim());
  fd.append("nama_barang", isian.value.nama_barang.trim());
  fd.append("ukuran", isian.value.ukuran.trim());
  if (fileGambarBaru.value) fd.append("gambar", fileGambarBaru.value);
  if (gambarDihapus.value) fd.append("hapus_gambar", "1");

  try {
    if (sparepartDiubah.value) {
      await API.put(`${URL_SPAREPART}/${sparepartDiubah.value.id}`, fd);
      tampilkanPesan("Sparepart berhasil diubah");
    } else {
      await API.post(URL_SPAREPART, fd);
      tampilkanPesan("Sparepart berhasil disimpan");
    }
    modal.value.close();
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

async function hapusSparepart(s) {
  tutupSemuaMenu();
  if (!(await konfirmasi(`Hapus sparepart "${s.nama_barang}"?`))) return;
  try {
    await API.hapus(`${URL_SPAREPART}/${s.id}`);
    tampilkanPesan("Sparepart berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

onMounted(muatData);
</script>

<template>
  <NavAtas />
  <main class="lebar">
    <div class="kartu">
      <div class="kepala-daftar">
        <h1>Sparepart</h1>
        <span class="info-jumlah">{{ semuaSparepart.length }} sparepart</span>
        <button @click="bukaModal()">+ Tambah Sparepart</button>
      </div>

      <div class="baris-filter">
        <select id="filter-brand" v-model="filterBrand">
          <option value="">Semua brand</option>
          <option v-for="b in semuaBrand" :key="b.id" :value="String(b.id)">
            {{ b.nama_brand }}
          </option>
        </select>
        <input
          id="cari-sparepart"
          v-model="kataCari"
          type="search"
          class="input-cari"
          placeholder="Cari kode, nama barang, atau ukuran..."
        />
      </div>

      <div id="daftar-sparepart">
        <p v-if="hasil.length === 0" class="kosong">
          Sparepart tidak ditemukan
        </p>
        <div v-for="s in hasil" :key="s.id" class="kartu-sparepart">
          <!-- Gambar (klik = buka ukuran penuh di tab baru) -->
          <a
            v-if="s.gambar"
            class="kotak-gambar"
            :href="s.gambar"
            target="_blank"
            title="Lihat gambar"
            ><img :src="s.gambar" alt="Gambar sparepart"
          /></a>
          <div v-else class="kotak-gambar"><IkonGambar /></div>

          <!-- Menu ⋯ di pojok kanan atas gambar -->
          <div class="aksi-kartu">
            <div class="menu-kartu">
              <button
                type="button"
                class="tombol-menu"
                title="Pilihan"
                @click.stop="bukaTutupMenu(s.id)"
              >
                ⋯
              </button>
              <div class="daftar-menu" :hidden="menuTerbuka !== s.id">
                <button type="button" @click="bukaModal(s)">
                  Ubah sparepart
                </button>
                <button
                  type="button"
                  class="menu-bahaya"
                  @click="hapusSparepart(s)"
                >
                  Hapus sparepart
                </button>
              </div>
            </div>
          </div>

          <div class="info-sparepart">
            <div class="kode-sparepart">{{ s.kode }}</div>
            <div class="nama-sparepart">{{ s.nama_barang }}</div>
            <div class="ukuran-sparepart">Ukuran: {{ s.ukuran || "-" }}</div>
          </div>
        </div>
      </div>
    </div>
  </main>

  <!-- Pop up tambah / ubah sparepart -->
  <dialog ref="modal" class="modal modal-lebar">
    <form
      ref="form"
      @submit.prevent="simpanSparepart"
      @keydown="enterPindahKolom"
    >
      <h3>
        {{ sparepartDiubah ? "Ubah Sparepart" : "Tambah Sparepart Baru" }}
      </h3>

      <div class="grid-2">
        <div class="field">
          <label for="kode">Kode *</label>
          <input
            id="kode"
            ref="inputKode"
            v-model="isian.kode"
            type="text"
            placeholder="SP-001"
            required
          />
        </div>
        <div class="field">
          <label for="nama-barang">Nama barang *</label>
          <input
            id="nama-barang"
            v-model="isian.nama_barang"
            type="text"
            placeholder="AS TEROT"
            required
          />
        </div>
        <div class="field">
          <label for="ukuran">Ukuran</label>
          <input
            id="ukuran"
            v-model="isian.ukuran"
            type="text"
            placeholder="12 mm / M / 3/4 inch"
          />
        </div>
      </div>

      <!-- Gambar: pratinjau di kiri, tombol di kanan -->
      <div class="field">
        <label>Gambar</label>
        <div class="pilih-gambar">
          <div id="pratinjau-gambar" class="kotak-gambar">
            <img
              v-if="alamatPratinjau"
              :src="alamatPratinjau"
              alt="Gambar sparepart"
            />
            <IkonGambar v-else />
          </div>
          <div class="tombol-gambar">
            <label for="file-gambar" class="tombol-garis">Pilih gambar</label>
            <input
              id="file-gambar"
              ref="inputFile"
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              hidden
              @change="pilihGambar"
            />
            <button
              id="hapus-gambar"
              type="button"
              class="sekunder"
              :hidden="!alamatPratinjau"
              @click="hapusGambar"
            >
              Hapus gambar
            </button>
            <span class="info-gambar">JPG atau PNG, maksimal 2 MB</span>
          </div>
        </div>
      </div>

      <div class="modal-aksi">
        <button
          type="button"
          class="sekunder tombol-batal"
          @click="modal.close()"
        >
          Batal
        </button>
        <button type="submit">Simpan</button>
      </div>
    </form>
  </dialog>
</template>
