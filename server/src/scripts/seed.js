import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { query } from "../db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const sqlPath = path.join(__dirname, "..", "sql", "seed.sql");
  const sql = await fs.readFile(sqlPath, "utf8");
  await query(sql);
  console.log("Seed complete.");
  process.exit(0);
}

run().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
