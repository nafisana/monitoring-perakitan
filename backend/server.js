require("dotenv").config();
const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { hubungkanDB } = require("./config/db");

// ===== Cek pengaturan wajib di .env =====
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET di .env wajib diisi, minimal 32 karakter acak");
  process.exit(1);
}
const PAKAI_HTTPS = process.env.USE_HTTPS === "true";

// ===== Penjaga login & peran =====
const {
  wajibLogin,
  bolehPeran,
  lihatSemuaUbahAdmin,
  aksesEstimasi,
} = require("./middleware/auth");

// ===== Route =====
const authRoutes = require("./routes/authRoutes");
const brandRoutes = require("./routes/brandRoutes");
const warnaRoutes = require("./routes/warnaRoutes");
const casingRoutes = require("./routes/casingRoutes");
const itemRoutes = require("./routes/itemRoutes");
const produkRoutes = require("./routes/produkRoutes");
const komposisiRoutes = require("./routes/komposisiRoutes");
const komposisiSparepartRoutes = require("./routes/komposisiSparepartRoutes");
const estimasiRoutes = require("./routes/estimasiRoutes");
const stokRoutes = require("./routes/stokRoutes");
const monitoringRoutes = require("./routes/monitoringRoutes");
const poMesinRoutes = require("./routes/poMesinRoutes");
const kebutuhanRoutes = require("./routes/kebutuhanRoutes");
const sparepartRoutes = require("./routes/sparepartRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// ===== Pengaturan dasar =====
// Lewat ngrok / Vite / Nginx di komputer yang sama: pakai IP asli pengguna untuk batas login
app.set("trust proxy", "loopback");

// Header keamanan standar
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // blob: untuk pratinjau gambar, res.cloudinary.com untuk gambar sparepart
        "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        "upgrade-insecure-requests": PAKAI_HTTPS ? [] : null,
      },
    },
    strictTransportSecurity: PAKAI_HTTPS,
  }),
);

// Simpan 2000+ item sekaligus melebihi batas bawaan 100 KB
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
// Tampilan hasil build Vue (npm run build) + gambar lama di uploads/
app.use(express.static(path.join(__dirname, "../dist")));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

hubungkanDB();

// ===== API =====
// Login Logout. Gagal login maksimal 10 kali per 15 menit per IP
const batasLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { pesan: "Terlalu banyak percobaan login, coba lagi 15 menit lagi" },
});
app.use("/api/auth/login", batasLogin);
app.use("/api/auth", authRoutes);

// Data master: semua boleh lihat, hanya admin boleh ubah
app.use("/api/brand", wajibLogin, lihatSemuaUbahAdmin, brandRoutes);
app.use("/api/warna", wajibLogin, lihatSemuaUbahAdmin, warnaRoutes);
app.use("/api/casing", wajibLogin, lihatSemuaUbahAdmin, casingRoutes);
app.use("/api/items", wajibLogin, lihatSemuaUbahAdmin, itemRoutes);
app.use("/api/produk", wajibLogin, lihatSemuaUbahAdmin, produkRoutes);
app.use("/api/komposisi", wajibLogin, lihatSemuaUbahAdmin, komposisiRoutes);
app.use(
  "/api/komposisi-sparepart",
  wajibLogin,
  lihatSemuaUbahAdmin,
  komposisiSparepartRoutes,
);
app.use("/api/sparepart", wajibLogin, lihatSemuaUbahAdmin, sparepartRoutes);

// Form estimasi: marketing & perakitan
app.use("/api/form-estimasi", wajibLogin, aksesEstimasi, estimasiRoutes);

// Halaman perakitan: hanya perakitan dan admin
app.use("/api/stok", wajibLogin, bolehPeran("perakitan"), stokRoutes);
app.use(
  "/api/monitoring",
  wajibLogin,
  bolehPeran("perakitan"),
  monitoringRoutes,
);
app.use("/api/po-mesin", wajibLogin, bolehPeran("perakitan"), poMesinRoutes);
app.use("/api/kebutuhan", wajibLogin, bolehPeran("perakitan"), kebutuhanRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
