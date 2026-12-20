// Pop up pesan yang bisa dipanggil dari mana saja, hasilnya berupa Promise
import { createApp, h } from "vue";
import DialogPesan from "../components/DialogPesan.vue";

function bukaDialog(props) {
  return new Promise((selesai) => {
    const wadah = document.createElement("div");
    document.body.appendChild(wadah);
    const app = createApp({
      render: () =>
        h(DialogPesan, {
          ...props,
          onSelesai: (hasil) => {
            app.unmount();
            wadah.remove();
            selesai(hasil);
          },
        }),
    });
    app.mount(wadah);
  });
}

// 1. Pesan Berhasil / Gagal, ditutup dengan OK
export function tampilkanPesan(teks, jenis = "sukses") {
  const gagal = jenis === "error";
  return bukaDialog({
    jenis,
    ikon: gagal ? "✕" : "✓",
    judul: gagal ? "Gagal" : "Berhasil",
    isi: teks,
  });
}

// 2. Konfirmasi Ya / Batal -> true / false
//    Pakai: if (!(await konfirmasi("Hapus data ini?"))) return;
export function konfirmasi(teks, labelYa = "Ya, lanjutkan") {
  return bukaDialog({
    jenis: "tanya",
    ikon: "?",
    judul: "Konfirmasi",
    isi: teks,
    mode: "konfirmasi",
    labelYa,
  });
}
