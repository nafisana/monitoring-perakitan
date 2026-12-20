<!-- Pop up pesan: Berhasil/Gagal (OK) atau Konfirmasi (Ya/Batal) -->
<script setup>
import { onMounted, ref } from "vue";

const props = defineProps({
  jenis: { type: String, default: "sukses" }, // sukses | error | tanya
  ikon: { type: String, default: "✓" },
  judul: { type: String, default: "" },
  isi: { type: String, default: "" },
  mode: { type: String, default: "ok" }, // ok | konfirmasi
  labelYa: { type: String, default: "Ya, lanjutkan" },
});
const emit = defineEmits(["selesai"]);

const dialog = ref(null);
const tombolUtama = ref(null);
let hasil = props.mode === "konfirmasi" ? false : null;

function tutup(nilai) {
  hasil = nilai;
  dialog.value.close();
}

onMounted(() => {
  dialog.value.showModal();
  tombolUtama.value.focus();
});
</script>

<template>
  <dialog
    ref="dialog"
    :class="['dialog-pesan', `dialog-${jenis}`]"
    @close="emit('selesai', hasil)"
  >
    <div class="dialog-ikon">{{ ikon }}</div>
    <h3>{{ judul }}</h3>
    <p>{{ isi }}</p>

    <button
      v-if="mode === 'ok'"
      ref="tombolUtama"
      type="button"
      @click="tutup(null)"
    >
      OK
    </button>

    <div v-else class="dialog-aksi">
      <button type="button" class="sekunder" @click="tutup(false)">
        Batal
      </button>
      <button ref="tombolUtama" type="button" @click="tutup(true)">
        {{ labelYa }}
      </button>
    </div>
  </dialog>
</template>
