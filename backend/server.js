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
const kebutuhanRoutes = require("./routes/kebutuhanRoutes");
const sparepartRoutes = require("./routes/sparepartRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// ===== Pengaturan dasar =====
// Di belakang Nginx: pakai IP asli pengguna untuk batas login
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

// Header keamanan standar
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "blob:"], // blob: untuk pratinjau gambar
        "upgrade-insecure-requests": PAKAI_HTTPS ? [] : null,
      },
    },
    strictTransportSecurity: PAKAI_HTTPS,
  }),
);

app.use(express.json());
app.use(cookieParser());
// Tampilan hasil build Vue (npm run build) + gambar upload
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
app.use("/api/kebutuhan", wajibLogin, bolehPeran("perakitan"), kebutuhanRoutes);

// ===== Frontend hasil build (Vite) =====
const folderDist = path.join(__dirname, "../dist");
app.use(express.static(folderDist));
app.get("/", (req, res) => res.redirect("/pages/login.html"));

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
