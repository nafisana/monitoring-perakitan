require("dotenv").config();
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");

const PERAN = ["admin", "marketing", "perakitan", "mesin"];

async function jalankan() {
  const [username, nama, password, peran] = process.argv.slice(2);

  if (!username || !nama || !password || !PERAN.includes(peran)) {
    console.log(
      'Cara pakai: node src/scripts/createUser.js <username> "<nama>" <password> <peran>',
    );
    console.log(`Peran: ${PERAN.join(", ")}`);
    process.exit(1);
  }

  // Password diacak (hash) sebelum disimpan
  const password_hash = await bcrypt.hash(password, 10);
  await pool.query(
    "INSERT INTO `user` (username, nama, password_hash, peran) VALUES (?, ?, ?, ?)",
    [username, nama, password_hash, peran],
  );
  console.log(`Akun "${username}" (${peran}) berhasil dibuat.`);
  process.exit(0);
}

jalankan().catch((err) => {
  console.error("Gagal:", err.message);
  process.exit(1);
});
