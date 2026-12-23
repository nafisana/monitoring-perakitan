<!-- Kartu brand + pencarian: dipakai halaman Perakitan & Form Estimasi -->
<script setup>
import { computed, onMounted, ref } from "vue";
import { API } from "../api.js";
import { tampilkanPesan } from "../utils/pesan.js";

const props = defineProps({
  judul: { type: String, required: true },
  tujuan: { type: String, required: true }, // halaman yang dibuka saat kartu diklik
});

const semuaBrand = ref([]);
const sudahDimuat = ref(false); // agar "tidak ditemukan" tidak muncul saat loading
const kataCari = ref("");

const hasil = computed(() =>
  semuaBrand.value.filter((b) =>
    b.nama_brand.toUpperCase().includes(kataCari.value.trim().toUpperCase()),
  ),
);

onMounted(async () => {
  try {
    const data = await API.get("/api/brand");
    data.sort((a, b) => a.nama_brand.localeCompare(b.nama_brand));
    semuaBrand.value = data;
    sudahDimuat.value = true;
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
});
</script>

<template>
  <div class="kartu">
    <div class="kepala-daftar">
      <h1>{{ judul }}</h1>
      <span id="jumlah-brand" class="info-jumlah"
        >{{ hasil.length }} brand</span
      >
    </div>
    <input
      id="cari-brand"
      v-model="kataCari"
      type="search"
      class="input-cari"
      placeholder="Cari brand..."
      autocomplete="off"
    />
    <p v-if="sudahDimuat && hasil.length === 0" class="kosong-brand">
      Brand tidak ditemukan
    </p>
    <div v-else id="daftar-brand" class="grid-brand">
      <!-- Id brand dibawa lewat alamat (?brand=) -->
      <a
        v-for="b in hasil"
        :key="b.id"
        class="kartu-brand"
        :href="`${props.tujuan}?brand=${b.id}`"
        ><div class="nama-brand">{{ b.nama_brand }}</div></a
      >
    </div>
  </div>
</template>
