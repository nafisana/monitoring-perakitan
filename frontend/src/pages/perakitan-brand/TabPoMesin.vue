<script setup>
defineProps({
  aktif: { type: Boolean, default: false },
});
</script>

<template>
  <section id="tab-po-mesin" :class="['isi-tab', { aktif }]"></section>
</template>
