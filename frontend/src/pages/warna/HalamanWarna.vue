<!-- Halaman Warna: tampilkan (tabel), cari, tambah, ubah, hapus -->
<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";
import { enterPindahKotak } from "../../utils/form.js";

const URL_WARNA = "/api/warna";

const semuaWarna = ref([]);
const kataCari = ref("");
const idDiubah = ref(null); // null = mode tambah, berisi id = mode ubah
const isian = ref({ warna: "", kode_warna: "", kode_masterbatch: "" });
const modal = ref(null);
const inputNama = ref(null);

const hasil = computed(() => {
  const kata = kataCari.value.trim().toUpperCase();
  return semuaWarna.value.filter(
    (w) =>
      w.warna.includes(kata) ||
      w.kode_warna.includes(kata) ||
      (w.kode_masterbatch || "").includes(kata),
  );
});

async function muatWarna() {
  try {
    semuaWarna.value = await API.get(URL_WARNA);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Tanpa data = tambah, dengan data = ubah
async function bukaModal(w = null) {
  idDiubah.value = w ? w.id : null;
  isian.value = {
    warna: w ? w.warna : "",
    kode_warna: w ? w.kode_warna : "",
    kode_masterbatch: w ? w.kode_masterbatch || "" : "",
  };
  modal.value.showModal();
  await nextTick();
  inputNama.value.focus();
}

async function simpanWarna() {
  const data = {
    warna: isian.value.warna.trim().toUpperCase(),
    kode_warna: isian.value.kode_warna.trim().toUpperCase(),
    kode_masterbatch: isian.value.kode_masterbatch.trim().toUpperCase(),
  };
  try {
    if (idDiubah.value) {
      await API.put(`${URL_WARNA}/${idDiubah.value}`, data);
      modal.value.close();
      tampilkanPesan("Warna berhasil diubah");
    } else {
      await API.post(URL_WARNA, data);
      modal.value.close();
      tampilkanPesan("Warna berhasil ditambahkan");
    }
    muatWarna();
  } catch (err) {
    // pop up form tetap terbuka, pesan gagal muncul di atasnya
    tampilkanPesan(err.message, "error");
  }
}

async function hapusWarna(w) {
  if (!(await konfirmasi(`Hapus warna "${w.warna}"?`))) return;
  try {
    await API.hapus(`${URL_WARNA}/${w.id}`);
    tampilkanPesan("Warna berhasil dihapus");
    muatWarna();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

onMounted(muatWarna);
</script>

<template>
  <NavAtas />
  <main class="lebar">
    <div class="kartu">
      <div class="baris-filter">
        <input
          id="cari-warna"
          v-model="kataCari"
          type="search"
          class="input-cari"
          placeholder="Cari nama warna atau kode..."
        />
        <button @click="bukaModal()">+ Tambah Warna</button>
      </div>

      <div class="kartu-data">
        <div class="gulir-tabel">
          <table class="tabel-item tabel-warna">
            <thead>
              <tr>
                <th>No</th>
                <th>Warna</th>
                <th>Kode Warna</th>
                <th>Kode Masterbatch</th>
                <th class="aksi-item">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="hasil.length === 0">
                <td colspan="5" class="kosong">Warna tidak ditemukan</td>
              </tr>
              <tr v-for="(w, index) in hasil" :key="w.id">
                <td>{{ index + 1 }}</td>
                <td>{{ w.warna }}</td>
                <td>{{ w.kode_warna }}</td>
                <td>{{ w.kode_masterbatch || "-" }}</td>
                <td class="aksi-item">
                  <div class="tombol-baris">
                    <button
                      type="button"
                      class="tombol-ubah"
                      @click="bukaModal(w)"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      class="tombol-hapus"
                      @click="hapusWarna(w)"
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </main>

  <!-- Pop up tambah / ubah warna. Enter pindah ke kotak berikutnya -->
  <dialog ref="modal" class="modal">
    <form @submit.prevent="simpanWarna" @keydown="enterPindahKotak">
      <h3>{{ idDiubah ? "Ubah Warna" : "Tambah Warna Baru" }}</h3>

      <div class="field">
        <label for="nama-warna">Nama warna</label>
        <input
          id="nama-warna"
          ref="inputNama"
          v-model="isian.warna"
          type="text"
          required
        />
      </div>
      <div class="field">
        <label for="kode-warna">Kode warna</label>
        <input
          id="kode-warna"
          v-model="isian.kode_warna"
          type="text"
          required
        />
      </div>
      <div class="field">
        <label for="kode-masterbatch">Kode masterbatch</label>
        <input
          id="kode-masterbatch"
          v-model="isian.kode_masterbatch"
          type="text"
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
