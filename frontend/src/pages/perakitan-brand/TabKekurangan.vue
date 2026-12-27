<!-- Tab Kekurangan Casing: stok akhir = SO terakhir + PO minggu ini − kebutuhan EO -->
<script setup>
import { computed, inject, nextTick, onMounted, ref, watch } from "vue";
import { API } from "../../api.js";
import { formatAngka, periodeSingkat } from "../../utils/format.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";

const props = defineProps({
  brandId: { type: Number, required: true },
  aktif: { type: Boolean, default: false },
});

const user = inject("user");

const URL_KEKURANGAN = "/api/monitoring";
const URL_PO_MESIN = "/api/po-mesin";
const URL_ESTIMASI = "/api/form-estimasi";

const estimasiDikirim = ref([]); // estimasi dikirim milik brand ini
const daftarTahun = ref(null); // null = belum dimuat
const daftarEstimasi = ref(null);
const pilihTahun = ref("");
const pilihEstimasi = ref("");
const dataKekurangan = ref(null);
const kcCari = ref("");
const hanyaKurang = ref(false);

// Isian yang belum disimpan, disimpan sementara di browser supaya tidak hilang
// saat pindah tab, pindah menu, atau halaman dimuat ulang:
//   po:      { itemId: angka }, berlaku untuk SO tanggalSo saja
//   rencana: { estimasiId: { itemId: angka } }
const KUNCI_ISIAN = `kekurangan-${user.id}-${props.brandId}`;
const belumDisimpan = ref({
  tanggalSo: null,
  po: {},
  rencana: {},
  ...JSON.parse(localStorage.getItem(KUNCI_ISIAN)),
});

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
  let items = [];
  if (pilihEstimasi.value) {
    try {
      const hasil = await API.get(`${URL_KEKURANGAN}/${pilihEstimasi.value}`);
      items = hasil.items;
      // SO baru sudah memuat PO lama, jadi PO yang belum disimpan ikut dikosongkan
      if (belumDisimpan.value.tanggalSo !== hasil.tanggal_so) {
        belumDisimpan.value.tanggalSo = hasil.tanggal_so;
        belumDisimpan.value.po = {};
      }
    } catch (err) {
      tampilkanPesan(err.message, "error");
    }
  }
  const { po } = belumDisimpan.value;
  const rencana = belumDisimpan.value.rencana[pilihEstimasi.value] || {};
  dataKekurangan.value = items.map((m) => ({
    ...m,
    isiPo: po[m.item_id] ?? m.po_pcs ?? "",
    isiRencana: rencana[m.item_id] ?? (m.rencana_pcs || ""),
    // Dari angka tersimpan, supaya baris tidak hilang saat PO sedang diketik
    kurangTersimpan: m.so_pcs + (m.po_pcs || 0) - m.keb_eo < 0,
  }));
}

const stokSaatIni = (m) => m.so_pcs + (Number(m.isiPo) || 0);
const stokAkhir = (m) => stokSaatIni(m) - m.keb_eo;

// ========== 3. ISIAN PO & RENCANA INJECT ==========
const poDiubah = (m) => Number(m.isiPo) !== (m.po_pcs || 0);
const rencanaDiubah = (m) => Number(m.isiRencana) !== (m.rencana_pcs || 0);
const diubah = (m) => poDiubah(m) || rencanaDiubah(m);
const kurangDariMoq = (m) =>
  Number(m.isiRencana) > 0 && m.moq !== null && m.isiRencana < m.moq;

// Rencana inject yang tampil sudah sama dengan PO di mesin
const terkirim = (m) =>
  m.terkirim_pcs > 0 && Number(m.isiRencana) === m.terkirim_pcs;
// PO baru, atau PO yang quantity-nya diubah / dikosongkan setelah dikirim
const belumDikirim = (m) => Number(m.isiRencana) !== (m.terkirim_pcs || 0);

const jumlahDiubah = computed(
  () => (dataKekurangan.value || []).filter(diubah).length,
);

// Catat angka yang beda dari server ke simpanan sementara
function catatIsian(m) {
  const { po, rencana } = belumDisimpan.value;
  const rencanaIni = (rencana[pilihEstimasi.value] ??= {});
  if (poDiubah(m)) po[m.item_id] = m.isiPo;
  else delete po[m.item_id];
  if (rencanaDiubah(m)) rencanaIni[m.item_id] = m.isiRencana;
  else delete rencanaIni[m.item_id];
  if (Object.keys(rencanaIni).length === 0) delete rencana[pilihEstimasi.value];
}
watch(
  belumDisimpan,
  (isi) => localStorage.setItem(KUNCI_ISIAN, JSON.stringify(isi)),
  { deep: true },
);

// Panah atas/bawah dan Enter = pindah baris di kolom yang sama, angka tidak berubah
function pindahBaris(event, arah) {
  const td = event.target.closest("td");
  const baris = td.parentElement;
  const tujuan =
    arah === "atas" ? baris.previousElementSibling : baris.nextElementSibling;
  const kotak = tujuan?.cells[td.cellIndex].querySelector("input");
  kotak?.focus();
  kotak?.select();
}

// Tampilkan lagi item ini kalau tersembunyi, lalu sorot kotak rencana injectnya
async function tunjukkanRencana(m) {
  kcCari.value = "";
  hanyaKurang.value = false;
  await nextTick();
  document.getElementById(`kc-rencana-${m.item_id}`).focus();
}

// true kalau semua rencana inject di baris ini memenuhi MOQ
async function cekMoq(baris) {
  const salah = baris.find(kurangDariMoq);
  if (!salah) return true;
  await tampilkanPesan(
    `Rencana inject ${salah.kode_item} di bawah MOQ. Minimal ${formatAngka(salah.moq)} pcs.`,
    "error",
  );
  tunjukkanRencana(salah);
  return false;
}

async function simpanKeServer(baris) {
  await API.put(`${URL_KEKURANGAN}/${pilihEstimasi.value}`, {
    tanggal_so: belumDisimpan.value.tanggalSo,
    po: baris
      .filter(poDiubah)
      .map((m) => ({ item_id: m.item_id, qty: Number(m.isiPo) })),
    rencana: baris
      .filter(rencanaDiubah)
      .map((m) => ({ item_id: m.item_id, qty: Number(m.isiRencana) })),
  });
  belumDisimpan.value.po = {};
  delete belumDisimpan.value.rencana[pilihEstimasi.value];
}

async function simpanIsian() {
  const baris = (dataKekurangan.value || []).filter(diubah);
  if (baris.length === 0) {
    tampilkanPesan("Tidak ada perubahan untuk disimpan", "error");
    return;
  }
  if (!(await cekMoq(baris.filter(rencanaDiubah)))) return;
  try {
    await simpanKeServer(baris);
    tampilkanPesan("Data disimpan");
    await muatKekurangan();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== 4. KIRIM KE MESIN ==========
// Perubahan yang belum disimpan ikut disimpan dulu, lalu rencana inject jadi PO
async function kirimKeMesin() {
  const semua = dataKekurangan.value || [];
  const kirim = semua.filter(belumDikirim);
  if (kirim.length === 0) {
    tampilkanPesan("Tidak ada rencana inject baru untuk dikirim", "error");
    return;
  }
  if (!(await cekMoq(kirim))) return;

  if (!(await konfirmasi(`Kirim ${kirim.length} item ke mesin?`, "Ya, kirim")))
    return;

  try {
    const baris = semua.filter(diubah);
    if (baris.length > 0) await simpanKeServer(baris);
    await API.post(`${URL_PO_MESIN}/${pilihEstimasi.value}`, {
      item_ids: kirim.map((m) => m.item_id),
    });
    tampilkanPesan(`${kirim.length} item dikirim ke mesin`);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
  await muatKekurangan();
}

// ========== 5. TAMPILKAN TABEL ==========
const hasil = computed(() => {
  const kata = kcCari.value.trim().toUpperCase();
  return (dataKekurangan.value || []).filter(
    (m) =>
      `${m.kode_item} ${m.nama_item || ""}`.toUpperCase().includes(kata) &&
      (!hanyaKurang.value || m.kurangTersimpan),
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
            {{ periodeSingkat(e.periode, e.periode_selesai) }} · {{ e.no_order
            }}{{
              e.id !== pilihEstimasi && belumDisimpan.rencana[e.id]
                ? " (belum disimpan)"
                : ""
            }}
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
      <span class="so-belum" :hidden="jumlahDiubah === 0"
        >{{ jumlahDiubah }} item belum disimpan</span
      >
      <button type="button" id="kc-simpan" @click="simpanIsian">Simpan</button>
      <button type="button" id="kc-kirim" class="terima" @click="kirimKeMesin">
        Kirim ke Mesin
      </button>
    </div>

    <div class="tabel-beku">
      <div class="gulir-tabel">
        <table class="tabel-item tabel-kekurangan">
          <thead>
            <tr>
              <th>Kode item</th>
              <th>Nama item</th>
              <th>PO minggu ini<span class="sub-th">(pcs)</span></th>
              <th>Stok saat ini<span class="sub-th">(pcs)</span></th>
              <th>Kebutuhan EO<span class="sub-th">(pcs)</span></th>
              <th>Stok akhir<span class="sub-th">(pcs)</span></th>
              <th>MOQ<span class="sub-th">(pcs)</span></th>
              <th>Rencana inject<span class="sub-th">(pcs)</span></th>
            </tr>
          </thead>
          <tbody v-if="dataKekurangan" id="kc-tabel">
            <tr v-if="hasil.length === 0">
              <td colspan="8" class="kosong">
                {{
                  pilihEstimasi
                    ? "Item tidak ditemukan"
                    : "Pilih estimasi yang sudah dikirim"
                }}
              </td>
            </tr>
            <!-- v-memo: saat mengetik, hanya baris itu yang digambar ulang (tetap ringan untuk 2000+ item) -->
            <tr
              v-for="m in hasil"
              v-memo="[m, m.isiPo, m.isiRencana]"
              :key="m.item_id"
              :class="{ diubah: diubah(m) }"
            >
              <td class="kode-item">{{ m.kode_item }}</td>
              <td :title="m.nama_item">{{ m.nama_item || "-" }}</td>
              <td>
                <input
                  v-model="m.isiPo"
                  type="number"
                  min="0"
                  class="input-kc"
                  @input="catatIsian(m)"
                  @keydown.enter.prevent="pindahBaris($event, 'bawah')"
                  @keydown.down.prevent="pindahBaris($event, 'bawah')"
                  @keydown.up.prevent="pindahBaris($event, 'atas')"
                />
              </td>
              <td :class="{ nol: !stokSaatIni(m) }">
                {{ formatAngka(stokSaatIni(m)) }}
              </td>
              <td :class="{ nol: !m.keb_eo }">{{ formatAngka(m.keb_eo) }}</td>
              <td
                :class="{
                  minus: stokAkhir(m) < 0,
                  nol: !stokAkhir(m),
                }"
              >
                {{ formatAngka(stokAkhir(m)) }}
              </td>
              <td :class="{ nol: !m.moq }">
                {{ m.moq ? formatAngka(m.moq) : "-" }}
              </td>
              <td :class="{ terkirim: terkirim(m) }">
                <input
                  :id="`kc-rencana-${m.item_id}`"
                  v-model="m.isiRencana"
                  type="number"
                  min="0"
                  :class="['input-kc', { 'kurang-moq': kurangDariMoq(m) }]"
                  @input="catatIsian(m)"
                  @keydown.enter.prevent="pindahBaris($event, 'bawah')"
                  @keydown.down.prevent="pindahBaris($event, 'bawah')"
                  @keydown.up.prevent="pindahBaris($event, 'atas')"
                />
              </td>
            </tr>
          </tbody>
          <tbody v-else id="kc-tabel"></tbody>
        </table>
      </div>
    </div>
  </section>
</template>
