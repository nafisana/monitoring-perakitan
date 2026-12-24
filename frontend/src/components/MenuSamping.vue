<!-- Menu samping: link sesuai peran, Database bisa dibuka-tutup.
     Dipasang lewat NavAtas.vue, daftar menunya di akses.js -->
<script setup>
import { computed, inject, ref } from "vue";
import { DAFTAR_MENU, bolehBuka, cariMenuAktif } from "../akses.js";

defineProps({
  laci: { type: Boolean, default: false }, // layar sempit: menu melayang di atas halaman
});
const emit = defineEmits(["tutup"]);

const user = inject("user");
const { induk, menu: aktif } = cariMenuAktif(location.pathname);

const menu = computed(() =>
  DAFTAR_MENU.filter((m) => m.isi || bolehBuka(m.href, user.peran)),
);

// Dropdown yang terbuka: otomatis terbuka kalau halamannya ada di dalamnya
const dropdownTerbuka = ref(induk?.label);

function bukaTutupDropdown(label) {
  dropdownTerbuka.value = dropdownTerbuka.value === label ? null : label;
}
</script>

<template>
  <div v-if="laci" class="tirai-menu" @click="emit('tutup')"></div>
  <aside class="menu-samping">
    <div class="kepala-menu">
      <strong>JSP</strong>
      <button
        v-if="laci"
        type="button"
        class="tutup-menu"
        title="Tutup menu"
        aria-label="Tutup menu"
        @click="emit('tutup')"
      >
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>

    <nav class="isi-menu">
      <template v-for="m in menu" :key="m.label">
        <!-- Menu dengan dropdown -->
        <template v-if="m.isi">
          <button
            type="button"
            :class="['baris-menu', { terbuka: dropdownTerbuka === m.label }]"
            :aria-expanded="dropdownTerbuka === m.label"
            @click="bukaTutupDropdown(m.label)"
          >
            {{ m.label }}
            <svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg>
          </button>
          <div v-if="dropdownTerbuka === m.label" class="anak-menu">
            <a
              v-for="a in m.isi"
              :key="a.href"
              :href="a.href"
              :class="['baris-menu', { aktif: a === aktif }]"
              @click="emit('tutup')"
              >{{ a.label }}</a
            >
          </div>
        </template>

        <!-- Menu biasa -->
        <a
          v-else
          :href="m.href"
          :class="['baris-menu', { aktif: m === aktif }]"
          @click="emit('tutup')"
          >{{ m.label }}</a
        >
      </template>
    </nav>
  </aside>
</template>
