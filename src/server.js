require("dotenv").config();
const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const { connectDB } = require("./config/db");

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
const estimasiRoutes = require("./routes/estimasiRoutes");
const stokRoutes = require("./routes/stokRoutes");
const monitoringRoutes = require("./routes/monitoringRoutes");
const kebutuhanRoutes = require("./routes/kebutuhanRoutes");
const sparepartRoutes = require("./routes/sparepartRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// ===== Pengaturan dasar =====
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "../public")));

connectDB();

// ===== API =====
// Login Logout
app.use("/api/auth", authRoutes);

// Data master: semua boleh lihat, hanya admin boleh ubah
app.use("/api/brand", wajibLogin, lihatSemuaUbahAdmin, brandRoutes);
app.use("/api/warna", wajibLogin, lihatSemuaUbahAdmin, warnaRoutes);
app.use("/api/casing", wajibLogin, lihatSemuaUbahAdmin, casingRoutes);
app.use("/api/items", wajibLogin, lihatSemuaUbahAdmin, itemRoutes);
app.use("/api/produk", wajibLogin, lihatSemuaUbahAdmin, produkRoutes);
app.use("/api/komposisi", wajibLogin, lihatSemuaUbahAdmin, komposisiRoutes);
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

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
