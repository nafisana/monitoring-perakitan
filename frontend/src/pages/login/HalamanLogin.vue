<!-- Halaman Login: tanpa navbar -->
<script setup>
import { ref } from "vue";
import { HALAMAN_AWAL } from "../../akses.js";

const username = ref("");
const password = ref("");
const pesanLogin = ref("");
const sedangMasuk = ref(false);

async function masuk() {
  pesanLogin.value = "";
  sedangMasuk.value = true;
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username.value.trim(),
        password: password.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.pesan || "Gagal masuk");

    // Kalau sebelumnya dilempar dari halaman lain, kembali ke sana
    const kembali = new URLSearchParams(location.search).get("kembali");
    location.href = kembali || HALAMAN_AWAL[data.user.peran] || "/";
  } catch (err) {
    pesanLogin.value = err.message;
    sedangMasuk.value = false;
  }
}
</script>

<template>
  <main class="wadah-login">
    <form id="form-login" class="kartu kotak-login" @submit.prevent="masuk">
      <h1>CV. JAYA SETYA PLASTIK</h1>

      <div class="field">
        <label for="username">Username</label>
        <input
          id="username"
          v-model="username"
          type="text"
          autocomplete="username"
          required
          autofocus
        />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
        />
      </div>

      <p id="pesan-login" class="pesan-login" :hidden="!pesanLogin">
        {{ pesanLogin }}
      </p>
      <button id="tombol-masuk" type="submit" :disabled="sedangMasuk">
        {{ sedangMasuk ? "Memeriksa..." : "Masuk" }}
      </button>
    </form>
  </main>
</template>
