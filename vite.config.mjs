// Pengaturan Vite: semua tampilan ada di frontend/, hasil build masuk ke dist/
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

const FOLDER_FRONTEND = resolve(import.meta.dirname, "frontend");

// index.html + setiap file .html di frontend/pages jadi satu halaman
const semuaHalaman = { index: resolve(FOLDER_FRONTEND, "index.html") };
for (const nama of readdirSync(resolve(FOLDER_FRONTEND, "pages"))) {
  if (nama.endsWith(".html")) {
    semuaHalaman[nama.replace(".html", "")] = resolve(
      FOLDER_FRONTEND,
      "pages",
      nama,
    );
  }
}

export default defineConfig({
  plugins: [vue()],
  root: FOLDER_FRONTEND,
  // frontend/public (CSS) disalin apa adanya, alamatnya tetap /css/...
  publicDir: "public",
  build: {
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: { input: semuaHalaman },
  },
  server: {
    port: 5173,
    // Izinkan dibuka lewat link ngrok
    allowedHosts: [".ngrok-free.dev"],
    // Saat dev: API dan gambar upload diambil dari server Express
    proxy: {
      "/api": "http://localhost:3000",
      "/uploads": "http://localhost:3000",
    },
  },
});
