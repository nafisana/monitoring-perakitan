<!-- Halaman Casing & Item: kartu per casing, filter brand, cari, tambah/ubah/hapus -->
<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import NavAtas from "../../components/NavAtas.vue";
import KotakSpek from "../../components/KotakSpek.vue";
import IkonHapus from "../../components/IkonHapus.vue";
import PilihWarnaCari from "../../components/PilihWarnaCari.vue";
import { API } from "../../api.js";
import { konfirmasi, tampilkanPesan } from "../../utils/pesan.js";
import { pakaiMenuKartu } from "../../utils/menu.js";

const URL_CASING = "/api/casing";
const URL_ITEM = "/api/items";
const URL_WARNA = "/api/warna";
const URL_BRAND = "/api/brand";

// Kolom casing di database (urutan sama dengan isian di pop up)
const KOLOM_CASING = [
  "no_seri",
  "nama_casing",
  "jenis_resin",
  "tonage",
  "ct",
  "cv",
  "berat_shoot",
  "berat_pcs",
  "sablon_cat_uv",
];

const semuaCasing = ref([]);
const semuaItem = ref([]);
const semuaWarna = ref([]);
const semuaBrand = ref([]);
const casingBrand = ref([]); // pasangan { casing_id, brand_id } dari komposisi produk
const kataCari = ref("");
const filterBrand = ref("");
const { menuTerbuka, bukaTutupMenu, tutupSemuaMenu } = pakaiMenuKartu();

// Pop up casing
const modalCasing = ref(null);
const formCasing = ref(null);
const casingDiubah = ref(null); // null = tambah casing, berisi id = ubah casing
const isianCasing = ref({});
const isiPacking = ref("");
const warnaTerpilih = ref([]); // warna yang dipilih saat tambah casing
const cariPilihWarna = ref("");
const inputCariPilihWarna = ref(null);
const hasilWarna = ref(null);

// Pop up tambah warna ke casing
const modalItem = ref(null);
const casingDipilih = ref(null);
const warnaItemDipilih = ref(null);
const cariWarnaItem = ref("");
const inputCariWarnaItem = ref(null);
const hasilWarnaItem = ref(null);
const pratinjauKode = ref("-");

// ========== AMBIL DATA ==========
async function muatData() {
  try {
    const [casing, item, warna, brand, pasangan] = await Promise.all([
      API.get(URL_CASING),
      API.get(URL_ITEM),
      API.get(URL_WARNA),
      API.get(URL_BRAND),
      API.get(`${URL_ITEM}/casing-brand`),
    ]);
    // Urutkan kartu casing sesuai abjad nama casing
    casing.sort((a, b) => a.nama_casing.localeCompare(b.nama_casing));
    semuaCasing.value = casing;
    semuaItem.value = item;
    semuaWarna.value = warna;
    semuaBrand.value = brand;
    casingBrand.value = pasangan;
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Apakah casing ini dipakai di produk milik brand tersebut?
// (casing dipakai bersama antar brand, jadi dilihat dari komposisi produk)
function casingDipakaiBrand(casingId, brandId) {
  return casingBrand.value.some(
    (x) => x.casing_id === casingId && x.brand_id === Number(brandId),
  );
}

// Item milik satu casing, diurutkan abjad nama item
function itemDariCasing(casingId) {
  return semuaItem.value
    .filter((i) => i.casing_id === casingId)
    .sort((a, b) => a.nama_item.localeCompare(b.nama_item));
}

// Isi packing casing = isi packing item pertamanya (semua warna sama)
function isiPackingCasing(casingId) {
  const item = itemDariCasing(casingId)[0];
  return item ? (item.isi_packing ?? "") : "";
}

// Kode masterbatch item diambil dari data warna
function kodeMasterbatch(item) {
  if (item.kode_masterbatch) return item.kode_masterbatch;
  const w = semuaWarna.value.find((x) => x.id === item.warna_id);
  return (w && w.kode_masterbatch) || "-";
}

// Nilai dari database -> angka, kosong tetap null
function keAngka(nilai) {
  return nilai === null || nilai === undefined ? null : Number(nilai);
}

const hasil = computed(() => {
  const kata = kataCari.value.trim().toUpperCase();
  return semuaCasing.value.filter((c) => {
    if (filterBrand.value && !casingDipakaiBrand(c.id, filterBrand.value))
      return false;
    const isiItem = itemDariCasing(c.id)
      .map((i) => `${i.kode_item} ${i.warna} ${kodeMasterbatch(i)}`)
      .join(" ");
    return `${c.no_seri || ""} ${c.nama_casing} ${isiItem}`
      .toUpperCase()
      .includes(kata);
  });
});

// ========== POP UP CASING (tambah / ubah) ==========
function bukaModalCasing(c = null) {
  tutupSemuaMenu();
  casingDiubah.value = c ? c.id : null;
  isianCasing.value = Object.fromEntries(
    KOLOM_CASING.map((k) => [k, c ? (c[k] ?? "") : ""]),
  );
  // Isi packing: saat ubah, ambil dari item casing ini
  isiPacking.value = c ? isiPackingCasing(c.id) : "";
  if (!c) {
    cariPilihWarna.value = "";
    warnaTerpilih.value = [];
  }
  modalCasing.value.showModal();
}

async function simpanCasing() {
  const data = {};
  for (const k of KOLOM_CASING) {
    data[k] = String(isianCasing.value[k] ?? "")
      .trim()
      .toUpperCase();
  }
  const packing = isiPacking.value || null;

  try {
    if (casingDiubah.value) {
      await API.put(`${URL_CASING}/${casingDiubah.value}`, data);
      // Isi packing berlaku untuk SEMUA item (warna) di casing ini
      await API.put(`${URL_ITEM}/casing/${casingDiubah.value}/isi-packing`, {
        isi_packing: packing,
      });
      modalCasing.value.close();
      tampilkanPesan("Casing berhasil diubah");
    } else {
      data.warna_ids = warnaTerpilih.value.map((w) => w.id);
      data.isi_packing = packing;
      if (data.warna_ids.length === 0) {
        tampilkanPesan("Pilih minimal satu warna", "error");
        return;
      }
      await API.post(`${URL_ITEM}/casing-baru`, data);
      modalCasing.value.close();
      tampilkanPesan(
        `Casing dan ${data.warna_ids.length} item berhasil disimpan`,
      );
    }
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// Pemilih warna (boleh lebih dari satu)
function pilihWarna(w) {
  warnaTerpilih.value.push(w);
  cariPilihWarna.value = "";
  inputCariPilihWarna.value.focus();
}

function batalPilihWarna(w) {
  warnaTerpilih.value = warnaTerpilih.value.filter((x) => x.id !== w.id);
}

// Enter di kotak cari warna = pilih hasil pertama.
// Kalau kotak cari kosong (selesai memilih warna) = simpan casing
function enterCariPilihWarna() {
  if (hasilWarna.value.pilihPertama()) return;
  if (!cariPilihWarna.value.trim()) formCasing.value.requestSubmit();
}

// Enter di kolom lain = pindah ke kolom berikutnya yang tampil.
// Di kolom terakhir, Enter = simpan form
function enterPindahKolom(e) {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
  if (e.target.id === "cari-pilih-warna") return;
  e.preventDefault();
  const form = e.currentTarget;
  const kolom = [...form.querySelectorAll("input")].filter(
    (el) => el.offsetParent !== null && !el.readOnly && !el.disabled,
  );
  const berikutnya = kolom[kolom.indexOf(e.target) + 1];
  if (berikutnya) {
    berikutnya.focus();
    berikutnya.select();
  } else {
    form.requestSubmit();
  }
}

// ========== POP UP TAMBAH WARNA KE CASING ==========
// Teks satu warna: "ORANGE RC · OR · TMO-1309-1061"
function teksWarna(w) {
  const bagian = [w.warna, w.kode_warna];
  if (w.kode_masterbatch) bagian.push(w.kode_masterbatch);
  return bagian.join(" · ");
}

async function bukaModalItem(c) {
  casingDipilih.value = c;
  gantiWarnaItem();
  modalItem.value.showModal();
  await nextTick();
  inputCariWarnaItem.value.focus();
}

// Setelah memilih: kotak cari diganti warna terpilih, lalu tampilkan calon kode item
async function pilihWarnaItem(w) {
  warnaItemDipilih.value = w;
  cariWarnaItem.value = "";
  try {
    const hasil = await API.post(`${URL_ITEM}/preview`, {
      casing_id: casingDipilih.value.id,
      warna_id: w.id,
    });
    pratinjauKode.value = hasil.kode_item;
  } catch {
    pratinjauKode.value = "-";
  }
}

// Klik × = batal pilih, kembali ke kotak cari
function gantiWarnaItem() {
  warnaItemDipilih.value = null;
  cariWarnaItem.value = "";
  pratinjauKode.value = "-";
}

async function klikGantiWarnaItem() {
  gantiWarnaItem();
  await nextTick();
  inputCariWarnaItem.value.focus();
}

async function simpanItem() {
  if (!warnaItemDipilih.value) {
    tampilkanPesan("Pilih warna dulu", "error");
    return;
  }
  try {
    await API.post(URL_ITEM, {
      casing_id: casingDipilih.value.id,
      warna_id: warnaItemDipilih.value.id,
      // Isi packing otomatis sama dengan warna lain di casing ini
      isi_packing: isiPackingCasing(casingDipilih.value.id) || null,
    });
    modalItem.value.close();
    tampilkanPesan("Warna berhasil ditambahkan");
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

// ========== HAPUS ==========
async function hapusItem(item) {
  if (!(await konfirmasi(`Hapus item ${item.kode_item}?`))) return;
  try {
    await API.hapus(`${URL_ITEM}/${item.id}`);
    tampilkanPesan("Item berhasil dihapus");
    muatData();
  } catch (err) {
    tampilkanPesan(err.message, "error");
  }
}

async function hapusCasing(c) {
  tutupSemuaMenu();
  const jumlahItem = itemDariCasing(c.id).length;
  if (jumlahItem > 0) {
    tampilkanPesan(
      `Casing ini masih punya ${jumlahItem} item. Hapus dulu item-itemnya di tabel bawah, baru hapus casing.`,
      "error",
    );
    return;
  }
  if (!(await konfirmasi(`Hapus casing "${c.nama_casing}"?`))) return;
  try {
    await API.hapus(`${URL_CASING}/${c.id}`);
    tampilkanPesan("Casing berhasil dihapus");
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
        <h1>Casing</h1>
        <span class="info-jumlah">{{ semuaCasing.length }} casing</span>
        <button @click="bukaModalCasing()">+ Tambah Casing</button>
      </div>

      <div class="baris-filter">
        <select id="filter-brand" v-model="filterBrand">
          <option value="">Semua brand</option>
          <option v-for="b in semuaBrand" :key="b.id" :value="String(b.id)">
            {{ b.nama_brand }}
          </option>
        </select>
        <input
          id="cari-casing"
          v-model="kataCari"
          type="search"
          class="input-cari"
          placeholder="Cari no seri, nama casing, atau kode item..."
        />
      </div>

      <div id="daftar-casing">
        <p v-if="hasil.length === 0" class="kosong">Casing tidak ditemukan</p>
        <div v-for="c in hasil" :key="c.id" class="kartu-data">
          <div class="kepala-kartu">
            <div>
              <div class="subjudul-kartu">
                {{ c.no_seri ? `No seri ${c.no_seri}` : "Tanpa no seri" }}
              </div>
              <div class="judul-kartu">{{ c.nama_casing }}</div>
            </div>
            <div class="aksi-kartu">
              <div class="menu-kartu">
                <button
                  type="button"
                  class="tombol-menu"
                  title="Pilihan"
                  @click.stop="bukaTutupMenu(c.id)"
                >
                  ⋯
                </button>
                <div class="daftar-menu" :hidden="menuTerbuka !== c.id">
                  <button type="button" @click="bukaModalCasing(c)">
                    Ubah casing
                  </button>
                  <button
                    type="button"
                    class="menu-bahaya"
                    @click="hapusCasing(c)"
                  >
                    Hapus casing
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="spek-grid">
            <KotakSpek label="Jenis resin" :nilai="c.jenis_resin" />
            <KotakSpek label="Tonage" :nilai="c.tonage" />
            <KotakSpek label="CT" :nilai="keAngka(c.ct)" />
            <KotakSpek label="CV" :nilai="c.cv" />
            <KotakSpek
              label="Berat shoot"
              :nilai="keAngka(c.berat_shoot)"
              satuan=" g"
            />
            <KotakSpek
              label="Berat pcs"
              :nilai="keAngka(c.berat_pcs)"
              satuan=" g"
            />
            <KotakSpek label="Sablon / cat / UV" :nilai="c.sablon_cat_uv" />
          </div>

          <div class="bagian-item">
            <div class="kepala-item">
              <span>Item ({{ itemDariCasing(c.id).length }} warna)</span
              ><button
                type="button"
                class="tombol-garis"
                @click="bukaModalItem(c)"
              >
                + Warna
              </button>
            </div>
            <div v-if="itemDariCasing(c.id).length > 0" class="gulir-tabel">
              <table class="tabel-item tabel-item-casing">
                <thead>
                  <tr>
                    <th>Kode item</th>
                    <th>Warna</th>
                    <th>Kode warna</th>
                    <th>Kode masterbatch</th>
                    <th>Nama item</th>
                    <th>Isi packing</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in itemDariCasing(c.id)" :key="item.id">
                    <td class="kode-item">{{ item.kode_item }}</td>
                    <td>{{ item.warna }}</td>
                    <td>{{ item.kode_warna }}</td>
                    <td>{{ kodeMasterbatch(item) }}</td>
                    <td>{{ item.nama_item }}</td>
                    <td>{{ item.isi_packing ?? "-" }}</td>
                    <td class="aksi-item">
                      <button
                        type="button"
                        class="tombol-ikon ikon-hapus"
                        :title="`Hapus item ${item.kode_item}`"
                        :aria-label="`Hapus item ${item.kode_item}`"
                        @click="hapusItem(item)"
                      >
                        <IkonHapus />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="kosong">Belum ada item. Klik + Warna.</p>
          </div>
        </div>
      </div>
    </div>
  </main>

  <!-- Pop up tambah / ubah casing -->
  <dialog ref="modalCasing" class="modal modal-lebar">
    <form
      ref="formCasing"
      @submit.prevent="simpanCasing"
      @keydown="enterPindahKolom"
    >
      <h3>{{ casingDiubah ? "Ubah Casing" : "Tambah Casing Baru" }}</h3>

      <div class="grid-2">
        <div class="field">
          <label for="no-seri">No seri</label>
          <input
            id="no-seri"
            v-model="isianCasing.no_seri"
            type="text"
            placeholder="10603657"
          />
        </div>
        <div class="field">
          <label for="nama-casing">Nama casing *</label>
          <input
            id="nama-casing"
            v-model="isianCasing.nama_casing"
            type="text"
            placeholder="BODY TRUK UNIVERSAL"
            required
          />
        </div>
        <div class="field">
          <label for="jenis-resin">Jenis resin</label>
          <input
            id="jenis-resin"
            v-model="isianCasing.jenis_resin"
            type="text"
            placeholder="KF-730"
          />
        </div>
        <div class="field">
          <label for="tonage">Tonage</label>
          <input
            id="tonage"
            v-model="isianCasing.tonage"
            type="number"
            placeholder="160"
          />
        </div>
        <div class="field">
          <label for="ct">CT (detik)</label>
          <input
            id="ct"
            v-model="isianCasing.ct"
            type="number"
            step="0.01"
            placeholder="30"
          />
        </div>
        <div class="field">
          <label for="cv">CV (cavity)</label>
          <input
            id="cv"
            v-model="isianCasing.cv"
            type="number"
            placeholder="1"
          />
        </div>
        <div class="field">
          <label for="berat-shoot">Berat shoot (g)</label>
          <input
            id="berat-shoot"
            v-model="isianCasing.berat_shoot"
            type="number"
            step="0.01"
            placeholder="53.3"
          />
        </div>
        <div class="field">
          <label for="berat-pcs">Berat pcs (g)</label>
          <input
            id="berat-pcs"
            v-model="isianCasing.berat_pcs"
            type="number"
            step="0.01"
            placeholder="53.3"
          />
        </div>
        <div class="field">
          <label for="sablon">Sablon / cat / UV</label>
          <input
            id="sablon"
            v-model="isianCasing.sablon_cat_uv"
            type="text"
            placeholder="Kosongkan jika tidak ada"
          />
        </div>
        <!-- Isi packing sama untuk semua warna di casing ini -->
        <div class="field">
          <label for="isi-packing">Isi packing (pcs/box)</label>
          <input
            id="isi-packing"
            v-model="isiPacking"
            type="number"
            min="1"
            placeholder="286"
          />
        </div>
      </div>

      <!-- Pilih warna: hanya tampil saat TAMBAH casing -->
      <div
        id="bagian-item"
        :style="{ display: casingDiubah ? 'none' : 'block' }"
      >
        <hr />
        <div class="field">
          <label for="cari-pilih-warna">Warna *</label>
          <div class="pemilih-warna">
            <input
              id="cari-pilih-warna"
              ref="inputCariPilihWarna"
              v-model="cariPilihWarna"
              type="search"
              placeholder="Ketik nama, kode warna, atau kode masterbatch..."
              autocomplete="off"
              @keydown.enter.prevent="enterCariPilihWarna"
            />
            <PilihWarnaCari
              id="hasil-warna"
              ref="hasilWarna"
              :kata="cariPilihWarna"
              :semua-warna="semuaWarna"
              :kecuali="warnaTerpilih.map((w) => w.id)"
              @pilih="pilihWarna"
            />
          </div>

          <!-- Daftar warna yang sudah dipilih -->
          <div
            id="warna-terpilih"
            class="daftar-warna-pilih"
            :hidden="warnaTerpilih.length === 0"
          >
            <template v-if="warnaTerpilih.length > 0">
              <div class="baris-warna-pilih judul">
                <span class="">Warna</span><span class="">Kode warna</span
                ><span class="">Kode masterbatch</span><span class=""></span>
              </div>
              <div
                v-for="w in warnaTerpilih"
                :key="w.id"
                class="baris-warna-pilih"
              >
                <span class="nama-warna">{{ w.warna }}</span><span
                  class="kode-teks"
                  >{{ w.kode_warna }}</span
                ><span class="kode-teks">{{ w.kode_masterbatch || "-" }}</span
                ><button
                  type="button"
                  :title="`Batal pilih ${w.warna}`"
                  @click="batalPilihWarna(w)"
                >
                  ×
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>

      <div class="modal-aksi">
        <button
          type="button"
          class="sekunder tombol-batal"
          @click="modalCasing.close()"
        >
          Batal
        </button>
        <button type="submit">Simpan</button>
      </div>
    </form>
  </dialog>

  <!-- Pop up tambah warna ke casing yang sudah ada -->
  <dialog id="modal-item" ref="modalItem" class="modal">
    <form @submit.prevent="simpanItem">
      <h3>Tambah Warna</h3>
      <p class="subjudul-modal">
        {{
          !casingDipilih
            ? "-"
            : casingDipilih.no_seri
              ? `${casingDipilih.nama_casing} · No seri ${casingDipilih.no_seri}`
              : casingDipilih.nama_casing
        }}
      </p>

      <div class="field">
        <label for="cari-warna-item">Warna</label>
        <div class="pemilih-warna">
          <!-- Sebelum memilih: kotak cari -->
          <input
            id="cari-warna-item"
            ref="inputCariWarnaItem"
            v-model="cariWarnaItem"
            type="search"
            placeholder="Ketik nama, kode warna, atau kode masterbatch..."
            autocomplete="off"
            :hidden="!!warnaItemDipilih"
            @keydown.enter.prevent="hasilWarnaItem.pilihPertama()"
          />
          <PilihWarnaCari
            id="hasil-warna-item"
            ref="hasilWarnaItem"
            :kata="cariWarnaItem"
            :semua-warna="semuaWarna"
            :kecuali="
              casingDipilih
                ? itemDariCasing(casingDipilih.id).map((i) => i.warna_id)
                : []
            "
            @pilih="pilihWarnaItem"
          />

          <!-- Sesudah memilih: warna terpilih tampil di dalam kotak -->
          <div class="warna-terpilih-kotak" :hidden="!warnaItemDipilih">
            <span>{{
              warnaItemDipilih ? teksWarna(warnaItemDipilih) : ""
            }}</span>
            <button
              type="button"
              title="Ganti warna"
              @click="klikGantiWarnaItem"
            >
              ×
            </button>
          </div>
        </div>
      </div>

      <!-- Isi packing otomatis ikut casing (diubah lewat "Ubah casing") -->
      <div class="field">
        <label for="pratinjau-kode">Kode item</label>
        <input
          id="pratinjau-kode"
          type="text"
          :value="pratinjauKode"
          readonly
          tabindex="-1"
        />
      </div>

      <div class="modal-aksi">
        <button
          type="button"
          class="sekunder tombol-batal"
          @click="modalItem.close()"
        >
          Batal
        </button>
        <button type="submit">Simpan</button>
      </div>
    </form>
  </dialog>
</template>
