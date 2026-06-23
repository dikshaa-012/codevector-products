require("dotenv").config();

const fs = require("fs");
const path = require("path");
const pool = require("../src/db");

async function seed() {
  try {
    await pool.query(
      "TRUNCATE TABLE products RESTART IDENTITY"
    );

    const sql = fs.readFileSync(
      path.join(__dirname, "seed.sql"),
      "utf8"
    );

    await pool.query(sql);

    console.log("Seed completed successfully");

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seed();
