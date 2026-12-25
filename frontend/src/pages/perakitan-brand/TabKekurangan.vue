<!-- Tab Kekurangan Casing: stok saat ini − kebutuhan minggu ini − kebutuhan EO -->
<script setup>
import { computed, onMounted, ref } from "vue";
import { API } from "../../api.js";
import { formatAngka } from "../../utils/format.js";
import { tampilkanPesan } from "../../utils/pesan.js";

const props = defineProps({
  brandId: { type: Number, required: true },
  aktif: { type: Boolean, default: false },
});

const URL_KEKURANGAN = "/api/monitoring";
const URL_ESTIMASI = "/api/form-estimasi";

const estimasiDikirim = ref([]); // estimasi dikirim milik brand ini
const daftarTahun = ref(null); // null = belum dimuat
const daftarEstimasi = ref(null);
const pilihTahun = ref("");
const pilihEstimasi = ref("");
const dataKekurangan = ref(null);
const kcCari = ref("");
const hanyaKurang = ref(false);

// periode "2026-11-30", selesai "2026-12-05" -> "30 Nov – 5 Des"
function teksPeriode(mulai, selesai) {
  if (!mulai) return "-";
  const a = new Date(String(mulai).slice(0, 10) + "T00:00:00");
  const b = selesai ? new Date(String(selesai).slice(0, 10) + "T00:00:00") : a;
  const bln = (d) => d.toLocaleDateString("id-ID", { month: "short" });
  const awal =
    a.getMonth() === b.getMonth()
      ? `${a.getDate()}`
      : `${a.getDate()} ${bln(a)}`;
  return `${awal} – ${b.getDate()} ${bln(b)}`;
}

// Tahun estimasi diambil dari tanggal mulai periode
const tahunDari = (e) => String(e.periode).slice(0, 4);

// ========== 1. DAFTAR ESTIMASI BRAND INI ==========
async function muatPilihan() {
  try {
    const semua = await API.get(URL_ESTIMASI);
    estimasiDikirim.value = semua
      .filter((e) => e.status === "dikirim" && e.brand_id === props.brandId)
      .sort((a, b) => String(b.periode).localeCompare(String(a.periode)));

    // Pilihan tahun (terbaru di atas)
    daftarTahun.value = [...new Set(estimasiDikirim.value.map(tahunDari))];
    pilihTahun.value = daftarTahun.value[0] || "";
    isiPilihanEstimasi();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Isi pilihan estimasi sesuai tahun yang dipilih
function isiPilihanEstimasi() {
  daftarEstimasi.value = estimasiDikirim.value.filter(
    (e) => tahunDari(e) === pilihTahun.value,
  );
  pilihEstimasi.value = daftarEstimasi.value.length
    ? daftarEstimasi.value[0].id
    : "";
  muatKekurangan();
}

// ========== 2. AMBIL DATA ==========
async function muatKekurangan() {
  let hasil = [];
  if (pilihEstimasi.value) {
    try {
      hasil = await API.get(`${URL_KEKURANGAN}/${pilihEstimasi.value}`);
    } catch (err) {
      tampilkanPesan(err.message, "error");
    }
  }
  dataKekurangan.value = hasil;
}

// ========== 3. TAMPILKAN TABEL ==========
const hasil = computed(() => {
  const kata = kcCari.value.trim().toUpperCase();
  return dataKekurangan.value.filter(
    (m) =>
      `${m.kode_item} ${m.nama_item || ""}`.toUpperCase().includes(kata) &&
      (!hanyaKurang.value || m.kekurangan < 0),
  );
});

onMounted(muatPilihan);

defineExpose({ muatKekurangan });
</script>

<template>
  <section id="tab-kekurangan" :class="['isi-tab', { aktif }]">
    <div class="baris-filter">
      <select
        id="kc-tahun"
        v-model="pilihTahun"
        title="Tahun"
        @change="isiPilihanEstimasi"
      >
        <template v-if="daftarTahun">
          <option v-if="daftarTahun.length === 0" value="">-</option>
          <option v-for="t in daftarTahun" :key="t" :value="t">{{ t }}</option>
        </template>
      </select>
      <select
        id="kc-estimasi"
        v-model="pilihEstimasi"
        title="Estimasi order"
        @change="muatKekurangan"
      >
        <template v-if="daftarEstimasi">
          <option v-if="daftarEstimasi.length === 0" value="">
            Belum ada estimasi dikirim
          </option>
          <option v-for="e in daftarEstimasi" :key="e.id" :value="e.id">
            {{ teksPeriode(e.periode, e.periode_selesai) }} · {{ e.no_order }}
          </option>
        </template>
      </select>
      <label class="cek-kurang"
        ><input v-model="hanyaKurang" type="checkbox" id="kc-kurang" /> Hanya
        yang kurang</label
      >
      <input
        v-model="kcCari"
        type="search"
        id="kc-cari"
        placeholder="Cari kode atau nama item..."
        autocomplete="off"
      />
    </div>

    <div class="tabel-beku">
      <div class="gulir-tabel">
        <table class="tabel-item tabel-kekurangan">
          <thead>
            <tr>
              <th>Kode item</th>
              <th>Nama item</th>
              <th>Stok saat ini<span class="sub-th">(pcs)</span></th>
              <th>Kebutuhan minggu ini<span class="sub-th">(pcs)</span></th>
              <th>Kebutuhan EO<span class="sub-th">(pcs)</span></th>
              <th>Selisih<span class="sub-th">(pcs)</span></th>
            </tr>
          </thead>
          <tbody v-if="dataKekurangan" id="kc-tabel">
            <tr v-if="hasil.length === 0">
              <td colspan="6" class="kosong">
                {{
                  pilihEstimasi
                    ? "Item tidak ditemukan"
                    : "Pilih estimasi yang sudah dikirim"
                }}
              </td>
            </tr>
            <tr v-for="m in hasil" :key="m.item_id">
              <td class="kode-item">{{ m.kode_item }}</td>
              <td>{{ m.nama_item || "-" }}</td>
              <td :class="{ nol: !m.stok_pcs }">
                {{ formatAngka(m.stok_pcs) }}
              </td>
              <td :class="{ nol: !m.sisa_keb_minggu_ini }">
                {{ formatAngka(m.sisa_keb_minggu_ini) }}
              </td>
              <td :class="{ nol: !m.keb_eo }">{{ formatAngka(m.keb_eo) }}</td>
              <td
                :class="{
                  tebal: m.kekurangan,
                  minus: m.kekurangan < 0,
                  nol: !m.kekurangan,
                }"
              >
                {{ formatAngka(m.kekurangan) }}
              </td>
            </tr>
          </tbody>
          <tbody v-else id="kc-tabel"></tbody>
        </table>
      </div>
    </div>
  </section>
</template>
