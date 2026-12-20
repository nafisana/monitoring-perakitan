<!-- Kotak info kecil (label + nilai), kosong tampil "-" -->
<script setup>
defineProps({
  label: { type: String, required: true },
  nilai: { type: [String, Number], default: null },
  satuan: { type: String, default: "" },
});
</script>

<template>
  <div class="spek-kotak">
    <span class="spek-label">{{ label }}</span><span class="spek-nilai">{{
      nilai === null || nilai === undefined || nilai === ""
        ? "-"
        : `${nilai}${satuan}`
    }}</span>
  </div>
</template>
