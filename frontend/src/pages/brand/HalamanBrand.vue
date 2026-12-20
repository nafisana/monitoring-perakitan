<!-- Halaman Brand: tampilkan, cari, tambah, ubah, hapus -->
<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";

const URL_BRAND = "/api/brand";

const semuaBrand = ref([]);
const kataCari = ref("");
const idDiubah = ref(null); // null = mode tambah, berisi id = mode ubah
const namaBrand = ref("");
const modal = ref(null);
const inputNama = ref(null);

const hasil = computed(() =>
  semuaBrand.value.filter((b) =>
    b.nama_brand.toUpperCase().includes(kataCari.value.trim().toUpperCase()),
  ),
);

async function muatBrand() {
  try {
    semuaBrand.value = await API.get(URL_BRAND);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Tanpa data = tambah, dengan data = ubah
async function bukaModal(b = null) {
  idDiubah.value = b ? b.id : null;
  namaBrand.value = b ? b.nama_brand : "";
  modal.value.showModal();
  await nextTick();
  inputNama.value.focus();
}

async function simpanBrand() {
  const data = { nama_brand: namaBrand.value.trim().toUpperCase() };
  try {
    if (idDiubah.value) {
      await API.put(`${URL_BRAND}/${idDiubah.value}`, data);
      modal.value.close();
      tampilkanPesan("Brand berhasil diubah");
    } else {
      await API.post(URL_BRAND, data);
      modal.value.close();
      tampilkanPesan("Brand berhasil ditambahkan");
    }
    muatBrand();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

async function hapusBrand(b) {
  if (!(await konfirmasi(`Hapus brand "${b.nama_brand}"?`))) return;
  try {
    await API.hapus(`${URL_BRAND}/${b.id}`);
    tampilkanPesan("Brand berhasil dihapus");
    muatBrand();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

onMounted(muatBrand);
</script>

<template>
  <NavAtas />
  <main class="sempit">
    <div class="kartu">
      <div class="kepala-daftar">
        <h1>Brand</h1>
        <span class="info-jumlah">{{ semuaBrand.length }} brand</span>
        <button @click="bukaModal()">+ Tambah Brand</button>
      </div>

      <input
        id="cari-brand"
        v-model="kataCari"
        type="search"
        class="input-cari"
        placeholder="Cari nama brand..."
      />

      <ul class="daftar">
        <li v-if="hasil.length === 0" class="kosong">Brand tidak ditemukan</li>
        <li v-for="(b, index) in hasil" :key="b.id">
          <span
            ><span class="nomor">{{ index + 1 }}</span
            >{{ b.nama_brand }}</span
          >
          <span>
            <button type="button" @click="bukaModal(b)">Ubah</button>
            <button type="button" class="tolak" @click="hapusBrand(b)">
              Hapus
            </button>
          </span>
        </li>
      </ul>
    </div>
  </main>

  <!-- Pop up tambah / ubah brand -->
  <dialog ref="modal" class="modal">
    <form @submit.prevent="simpanBrand">
      <h3>{{ idDiubah ? "Ubah Brand" : "Tambah Brand Baru" }}</h3>

      <div class="field">
        <label for="nama-brand">Nama brand</label>
        <input
          id="nama-brand"
          ref="inputNama"
          v-model="namaBrand"
          type="text"
          placeholder="Contoh: JSP T"
          required
        />
      </div>

      <div class="modal-aksi">
        <button type="button" class="sekunder" @click="modal.close()">
          Batal
        </button>
        <button type="submit">Simpan</button>
      </div>
    </form>
  </dialog>
</template>
