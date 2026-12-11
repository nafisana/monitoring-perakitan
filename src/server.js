require("dotenv").config();
const express = require("express");
const path = require("path");
const { connectDB } = require("./config/db");

const warnaRoutes = require("./routes/warnaRoutes");
const itemRoutes = require("./routes/itemRoutes");
const casingRoutes = require("./routes/casingRoutes");
const brandRoutes = require("./routes/brandRoutes");
const produkRoutes = require("./routes/produkRoutes");
const komposisiRoutes = require("./routes/komposisiRoutes");
const estimasiRoutes = require("./routes/estimasiRoutes");
const kebutuhanRoutes = require("./routes/kebutuhanRoutes");
const stokRoutes = require("./routes/stokRoutes");
const monitoringRoutes = require("./routes/monitoringRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

connectDB();

// Route
app.use("/api/warna", warnaRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/casing", casingRoutes);
app.use("/api/brand", brandRoutes);
app.use("/api/produk", produkRoutes);
app.use("/api/komposisi", komposisiRoutes);
app.use("/api/form-estimasi", estimasiRoutes);
app.use("/api/kebutuhan", kebutuhanRoutes);
app.use("/api/stok", stokRoutes);
app.use("/api/monitoring", monitoringRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
