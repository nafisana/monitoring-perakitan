<!-- Satu lencana status estimasi: Draft / Dikirim / Diterima PPIC / Digantikan -->
<script setup>
import { computed } from "vue";

const props = defineProps({ estimasi: { type: Object, required: true } });

const NAMA_STATUS = {
  draft: "Draft",
  dikirim: "Dikirim",
  digantikan: "Digantikan",
};

const diterima = computed(
  () => props.estimasi.status === "dikirim" && props.estimasi.diterima_pada,
);
</script>

<template>
  <span
    :class="[
      'lencana-status',
      diterima ? 'status-diterima' : `status-${estimasi.status}`,
    ]"
    >{{
      diterima
        ? "Diterima PPIC"
        : NAMA_STATUS[estimasi.status] || estimasi.status
    }}</span
  >
</template>
