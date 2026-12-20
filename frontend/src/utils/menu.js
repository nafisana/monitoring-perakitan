// Menu "⋯" di kartu: hanya satu yang boleh terbuka, klik di luar = tertutup
import { onBeforeUnmount, onMounted, ref } from "vue";

export function pakaiMenuKartu() {
  const menuTerbuka = ref(null); // id kartu yang menunya terbuka

  function bukaTutupMenu(id) {
    menuTerbuka.value = menuTerbuka.value === id ? null : id;
  }
  const tutupSemuaMenu = () => (menuTerbuka.value = null);

  onMounted(() => document.addEventListener("click", tutupSemuaMenu));
  onBeforeUnmount(() => document.removeEventListener("click", tutupSemuaMenu));

  return { menuTerbuka, bukaTutupMenu, tutupSemuaMenu };
}
