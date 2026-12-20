<!-- Hasil cari warna yang melayang di bawah kotak cari (maksimal 8 warna) -->
<script setup>
import { computed } from "vue";

const props = defineProps({
  kata: { type: String, default: "" },
  semuaWarna: { type: Array, required: true },
  kecuali: { type: Array, default: () => [] }, // id warna yang tidak ditampilkan
});
const emit = defineEmits(["pilih"]);

const hasil = computed(() => {
  const kata = props.kata.trim().toUpperCase();
  if (!kata) return null;
  return props.semuaWarna
    .filter((w) => !props.kecuali.includes(w.id))
    .filter((w) =>
      `${w.warna} ${w.kode_warna} ${w.kode_masterbatch || ""}`
        .toUpperCase()
        .includes(kata),
    )
    .slice(0, 8);
});

// Enter di kotak cari = pilih hasil pertama. Hasil: true kalau ada yang dipilih
function pilihPertama() {
  if (!hasil.value || hasil.value.length === 0) return false;
  emit("pilih", hasil.value[0]);
  return true;
}
defineExpose({ pilihPertama });
</script>

<template>
  <div class="hasil-cari hasil-melayang">
    <template v-if="hasil">
      <div v-if="hasil.length === 0" class="hasil-kosong">
        Warna tidak ditemukan
      </div>
      <div
        v-for="w in hasil"
        :key="w.id"
        class="hasil-baris"
        @click="emit('pilih', w)"
      >
        <span>{{ w.warna }}</span><span class="hasil-info">{{
          w.kode_masterbatch
            ? `${w.kode_warna} · ${w.kode_masterbatch}`
            : w.kode_warna
        }}</span>
      </div>
    </template>
  </div>
</template>
