<!-- Tab PO Mesin: ringkasan rencana inject yang sudah dikirim ke mesin (hanya dilihat) -->
<script setup>
import { computed, onMounted, ref } from "vue";
import { API } from "../../api.js";
import { formatAngka, periodeSingkat } from "../../utils/format.js";
import { tampilkanPesan } from "../../utils/pesan.js";

const props = defineProps({
  brandId: { type: Number, required: true },
  aktif: { type: Boolean, default: false },
});

const URL_PO_MESIN = "/api/po-mesin";

const semuaPeriode = ref(null); // null = belum dimuat
const pilihTahun = ref("");
const pilihEstimasi = ref("");
const dataPo = ref(null);
const pmCari = ref("");

const tahunDari = (e) => String(e.periode).slice(0, 4);

// ========== 1. PILIHAN PERIODE ==========
const daftarTahun = computed(() => [
  ...new Set((semuaPeriode.value || []).map(tahunDari)),
]);
const daftarPeriode = computed(() =>
  (semuaPeriode.value || []).filter((e) => tahunDari(e) === pilihTahun.value),
);
const periodeAktif = computed(() =>
  daftarPeriode.value.find((e) => e.id === pilihEstimasi.value),
);

// "21 – 26 Des · EO-JSPT-2612-001 · Revisi PO 1"
function teksPilihan(e) {
  const revisi = e.revisi_po > 0 ? ` · Revisi PO ${e.revisi_po}` : "";
  return `${periodeSingkat(e.periode, e.periode_selesai)} · ${e.no_order}${revisi}`;
}

// Dipanggil juga setiap tab dibuka, supaya PO yang baru dikirim ikut tampil.
// Periode yang sedang dipilih tidak berubah
async function muatPeriode() {
  try {
    semuaPeriode.value = await API.get(
      `${URL_PO_MESIN}/brand/${props.brandId}`,
    );
    if (!periodeAktif.value) {
      pilihTahun.value = daftarTahun.value[0] || "";
      pilihPeriodeTerbaru();
      return;
    }
    await muatPo();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

function pilihPeriodeTerbaru() {
  pilihEstimasi.value = daftarPeriode.value[0]?.id ?? "";
  muatPo();
}

// ========== 2. ISI PO ==========
async function muatPo() {
  if (!pilihEstimasi.value) {
    dataPo.value = [];
    return;
  }
  try {
    dataPo.value = await API.get(`${URL_PO_MESIN}/${pilihEstimasi.value}`);
  } catch (err) {
    dataPo.value = [];
    tampilkanPesan(err.message, "error");
  }
}

const hasil = computed(() => {
  const kata = pmCari.value.trim().toUpperCase();
  return (dataPo.value || []).filter((p) =>
    `${p.no_order} ${p.kode_item} ${p.nama_item || ""}`
      .toUpperCase()
      .includes(kata),
  );
});

// Data casing yang belum diisi tampil "-"
const KOLOM_CASING = ["tonage", "ct", "cv", "berat_shoot", "berat_pcs"];
const angkaCasing = (nilai) =>
  isNaN(Number(nilai)) ? nilai : Number(nilai) || "-";

onMounted(muatPeriode);

defineExpose({ muatPeriode });
</script>

<template>
  <section id="tab-po-mesin" :class="['isi-tab', { aktif }]">
    <div class="baris-filter">
      <select
        id="pm-tahun"
        v-model="pilihTahun"
        title="Tahun"
        @change="pilihPeriodeTerbaru"
      >
        <template v-if="semuaPeriode">
          <option v-if="daftarTahun.length === 0" value="">-</option>
          <option v-for="t in daftarTahun" :key="t" :value="t">{{ t }}</option>
        </template>
      </select>
      <select
        id="pm-estimasi"
        v-model="pilihEstimasi"
        title="Periode"
        @change="muatPo"
      >
        <template v-if="semuaPeriode">
          <option v-if="daftarPeriode.length === 0" value="">
            Belum ada estimasi dikirim
          </option>
          <option v-for="e in daftarPeriode" :key="e.id" :value="e.id">
            {{ teksPilihan(e) }}
          </option>
        </template>
      </select>
      <input
        v-model="pmCari"
        type="search"
        id="pm-cari"
        placeholder="Cari no order, kode, atau nama item..."
        autocomplete="off"
      />
    </div>

    <div class="tabel-beku">
      <div class="gulir-tabel">
        <table class="tabel-item tabel-po-mesin">
          <thead>
            <tr>
              <th>No order</th>
              <th>Kode item</th>
              <th>Nama item</th>
              <th>LSD</th>
              <th>Jenis<br />material</th>
              <th>Quantity<span class="sub-th">(pcs)</span></th>
              <th>Keb.<br />shift</th>
              <th>Tonage</th>
              <th>CT</th>
              <th>CV</th>
              <th>Berat<br />shoot<span class="sub-th">(g)</span></th>
              <th>Berat<br />pcs<span class="sub-th">(g)</span></th>
              <th>Keb.<br />material<span class="sub-th">(kg)</span></th>
            </tr>
          </thead>
          <tbody id="pm-tabel">
            <tr v-if="dataPo && hasil.length === 0">
              <td colspan="13" class="kosong">
                {{
                  dataPo.length > 0
                    ? "PO tidak ditemukan"
                    : "Belum ada PO yang dikirim ke mesin"
                }}
              </td>
            </tr>
            <tr v-for="p in hasil" :key="p.no_order">
              <td>{{ p.no_order }}</td>
              <td class="kode-item">{{ p.kode_item }}</td>
              <td :title="p.nama_item">{{ p.nama_item || "-" }}</td>
              <td>
                {{
                  periodeSingkat(
                    periodeAktif?.periode,
                    periodeAktif?.periode_selesai,
                  )
                }}
              </td>
              <td>{{ p.jenis_resin || "-" }}</td>
              <td>
                <span
                  :class="{ direvisi: p.revisi > 0 }"
                  :title="p.revisi > 0 ? `Semula ${p.qty_semula}` : null"
                  >{{ formatAngka(p.qty) }}</span
                >
              </td>
              <td :class="{ nol: !p.kebutuhan_shift }">
                {{ p.kebutuhan_shift ?? "-" }}
              </td>
              <td
                v-for="k in KOLOM_CASING"
                :key="k"
                :class="{ nol: angkaCasing(p[k]) === '-' }"
              >
                {{ angkaCasing(p[k]) }}
              </td>
              <td :class="{ nol: !p.kebutuhan_material }">
                {{ p.kebutuhan_material ?? "-" }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
