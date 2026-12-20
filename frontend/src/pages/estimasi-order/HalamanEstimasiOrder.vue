<!-- Halaman PPIC: periksa estimasi yang sudah dikirim marketing -->
<script setup>
import { computed, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import KotakSpek from "../../components/KotakSpek.vue";
import { API } from "../../api.js";
import { tampilkanPesan } from "../../utils/pesan.js";
import { formatPeriode, formatTanggal } from "../../utils/format.js";

const URL_ESTIMASI = "/api/form-estimasi";
const URL_BRAND = "/api/brand";

const semuaEstimasi = ref(null); // null = belum dimuat
const semuaBrand = ref(null);
const filterBrand = ref("");
const estimasiAktif = ref(null); // estimasi yang sedang dibuka (lengkap dengan produk)
const barisPpic = ref([]); // isi tabel detail
const versiTabel = ref(0); // naik tiap dimuat ulang, supaya baris tabel dibuat ulang
const tabel = ref(null);

// ========== 1. AMBIL DATA ==========
async function muatData() {
  try {
    const [estimasi, daftarBrand] = await Promise.all([
      API.get(URL_ESTIMASI),
      API.get(URL_BRAND),
    ]);
    // PPIC hanya melihat estimasi yang sudah dikirim marketing
    semuaEstimasi.value = estimasi.filter((e) => e.status === "dikirim");
    semuaBrand.value = daftarBrand;
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== 2. TAMPILAN DAFTAR ==========
const hasil = computed(() =>
  (semuaEstimasi.value || []).filter(
    (e) => !filterBrand.value || e.brand_id === Number(filterBrand.value),
  ),
);

// ========== 3. TAMPILAN DETAIL ==========
async function bukaDetail(id) {
  try {
    const e = await API.get(`${URL_ESTIMASI}/${id}`);
    estimasiAktif.value = e;
    barisPpic.value = e.produk.map((p) => ({
      p,
      depan: p.rakit_minggu_depan ?? 0,
      sisa: p.rakit_sisa_minggu_ini ?? 0,
      ket: p.keterangan || "",
    }));
    versiTabel.value++;
    window.scrollTo(0, 0);
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

function kembaliKeDaftar() {
  estimasiAktif.value = null;
  muatData();
}

// Progres: berapa baris yang sudah diterima / ditolak
const jumlahDiperiksa = computed(
  () =>
    estimasiAktif.value.produk.filter((p) => p.status_ppic !== "menunggu")
      .length,
);

const total = (kolom) =>
  estimasiAktif.value.produk.reduce((jml, p) => jml + Number(p[kolom] || 0), 0);

// ========== 4. TERIMA / TOLAK SATU BARIS ==========
async function simpanBaris(b, status, urutan) {
  const keterangan = b.ket.trim();

  if (status === "ditolak" && !keterangan) {
    tampilkanPesan(
      "Isi keterangan dulu sebelum menolak, misalnya alasan penolakannya.",
      "error",
    );
    tabel.value.rows[urutan].querySelector(".input-keterangan").focus();
    return;
  }

  try {
    await API.put(`${URL_ESTIMASI}/produk/${b.p.id}/ppic`, {
      status_ppic: status,
      rakit_minggu_depan: Number(b.depan) || 0,
      rakit_sisa_minggu_ini: Number(b.sisa) || 0,
      keterangan,
    });
    await bukaDetail(estimasiAktif.value.id); // muat ulang supaya angka & progres terbaru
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
      <!-- ===== TAMPILAN 1: DAFTAR ESTIMASI YANG SUDAH DIKIRIM ===== -->
      <section id="tampilan-daftar" :hidden="!!estimasiAktif">
        <div class="kepala-daftar">
          <h1>PPIC</h1>
          <span id="jumlah-estimasi" class="info-jumlah"
            >{{ semuaEstimasi ? semuaEstimasi.length : 0 }} estimasi</span
          >
        </div>

        <div class="baris-filter">
          <select id="filter-brand" v-model="filterBrand">
            <template v-if="semuaBrand">
              <option value="">Semua brand</option>
              <option v-for="b in semuaBrand" :key="b.id" :value="String(b.id)">
                {{ b.nama_brand }}
              </option>
            </template>
          </select>
        </div>

        <div v-if="semuaEstimasi" id="daftar-estimasi">
          <p v-if="hasil.length === 0" class="kosong">
            Belum ada estimasi yang dikirim marketing
          </p>
          <div
            v-for="e in hasil"
            :key="e.id"
            class="kartu-data kartu-estimasi"
            @click="bukaDetail(e.id)"
          >
            <div class="kepala-kartu">
              <div>
                <div class="subjudul-kartu">{{ e.no_order }}</div>
                <div class="judul-kartu">
                  {{ e.nama_brand }} · Periode {{ formatPeriode(e.periode) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===== TAMPILAN 2: PERIKSA SATU ESTIMASI ===== -->
      <section v-if="estimasiAktif" id="tampilan-detail">
        <button id="tombol-kembali" class="sekunder" @click="kembaliKeDaftar">
          &larr; Kembali ke daftar
        </button>

        <div class="kartu-data">
          <div class="kepala-kartu">
            <div>
              <div id="detail-no-order" class="subjudul-kartu">
                {{ estimasiAktif.no_order }}
              </div>
              <div id="detail-judul" class="judul-kartu">
                {{ estimasiAktif.nama_brand }} · Periode
                {{ formatPeriode(estimasiAktif.periode) }}
              </div>
            </div>
            <span
              id="detail-progres"
              :class="[
                'lencana-progres',
                { selesai: jumlahDiperiksa === estimasiAktif.produk.length },
              ]"
              >{{ jumlahDiperiksa }} /
              {{ estimasiAktif.produk.length }} diperiksa</span
            >
          </div>

          <div id="detail-info" class="spek-grid">
            <KotakSpek label="Brand" :nilai="estimasiAktif.nama_brand" />
            <KotakSpek
              label="Periode"
              :nilai="formatPeriode(estimasiAktif.periode)"
            />
            <KotakSpek
              label="Dikirim pada"
              :nilai="formatTanggal(estimasiAktif.dikirim_pada)"
            />
            <KotakSpek label="Total estimasi" :nilai="total('qty_marketing')" />
            <KotakSpek
              label="Total rakit minggu depan"
              :nilai="total('rakit_minggu_depan')"
            />
          </div>

          <p class="petunjuk">
            Jika barang jadi masih dalam keadaan aman/cukup/overload, jangan
            dirakitkan dahulu. Sesuaikan estimasi rakit, lalu klik
            <strong>✓</strong> untuk menerima atau <strong>✗</strong> untuk
            menolak. Menolak wajib mengisi keterangan. Segera konfirmasi jika
            ada masalah dalam produk tersebut.
          </p>

          <div class="gulir-tabel">
            <table class="tabel-item tabel-ppic">
              <thead>
                <tr>
                  <th>Kode produk</th>
                  <th>Nama produk</th>
                  <th>Estimasi</th>
                  <th>Rakit minggu depan</th>
                  <th>Sisa minggu ini</th>
                  <th>Keterangan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="tabel-ppic" ref="tabel" :key="versiTabel">
                <tr v-if="barisPpic.length === 0">
                  <td colspan="8" class="kosong">
                    Estimasi ini tidak berisi produk.
                  </td>
                </tr>
                <!-- Sorot baris kalau angka PPIC berbeda dari estimasi marketing -->
                <tr
                  v-for="(b, urutan) in barisPpic"
                  :key="b.p.id"
                  :class="{
                    beda:
                      Number(b.p.rakit_minggu_depan) !==
                      Number(b.p.qty_marketing),
                  }"
                >
                  <td class="kode-item">{{ b.p.kode_produk || "-" }}</td>
                  <td>{{ b.p.nama_produk }}</td>
                  <td>{{ b.p.qty_marketing }}</td>
                  <!-- Saat ditolak, angka dikunci di 0 -->
                  <td>
                    <input
                      v-model="b.depan"
                      type="number"
                      min="0"
                      class="input-angka"
                      :disabled="b.p.status_ppic === 'ditolak'"
                    />
                  </td>
                  <td>
                    <input
                      v-model="b.sisa"
                      type="number"
                      min="0"
                      class="input-angka"
                      :disabled="b.p.status_ppic === 'ditolak'"
                    />
                  </td>
                  <td>
                    <input
                      v-model="b.ket"
                      type="text"
                      class="input-keterangan"
                      placeholder="Keterangan..."
                    />
                  </td>
                  <td :class="`ppic-${b.p.status_ppic}`">
                    {{ b.p.status_ppic }}
                  </td>
                  <!-- Tombol ✓ terima dan ✗ tolak -->
                  <td>
                    <div class="aksi-ppic">
                      <button
                        type="button"
                        class="terima kecil"
                        @click="simpanBaris(b, 'diterima', urutan)"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        class="tolak kecil"
                        @click="simpanBaris(b, 'ditolak', urutan)"
                      >
                        ✗
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>
