// require("dotenv").config();

const mysql = require("mysql2/promise");
// const fs = require("fs");

const pool = mysql.createPool({
  uri: process.env.MYSQL_URI,
  ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true },
  enableKeepAlive: true,
  connectTimeout: 30000,
  keepAliveInitialDelay: 0,
  maxIdle: 0,
  idleTimeout: 60000,
  dateStrings: true,
});

// koneksi ke database
const connectDB = async () => {
  try {
    const conn = await pool.getConnection();
    console.log("Berhasil terhubung ke database");
    conn.release();
  } catch (error) {
    console.error(`Error >>>> ${error}`);
    console.error("code:", error.code);
    if (error.errors)
      error.errors.forEach((e) => console.error(" -", e.code, e.message));
    process.exit(1);
  }
};

module.exports = { pool, connectDB };
