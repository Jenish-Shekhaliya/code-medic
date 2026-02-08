import "dotenv/config";
import pg from "pg";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { config } from "../src/config";

const { Pool } = pg;

async function setupDatabase() {
  console.log("🔧 Setting up database...");
  console.log(`📍 Connection URL: ${config.databaseUrl.replace(/:[^:@]+@/, ':***@')}\n`);

  const pool = new Pool({ connectionString: config.databaseUrl });

  try {
    // Read SQL file
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const sqlPath = join(__dirname, "setup-database.sql");
    const sql = readFileSync(sqlPath, "utf-8");

    // Execute SQL
    await pool.query(sql);

    console.log("✅ Database setup complete!");
    console.log("📋 Created tables:");
    console.log("  - tickets (with indexes and triggers)");

    // Check if table exists
    const result = await pool.query(`
      SELECT COUNT(*) as count FROM tickets;
    `);

    console.log(`\n📊 Current tickets in database: ${result.rows[0].count}`);
  } catch (err) {
    console.error("❌ Error setting up database:", err);
    throw err;
  } finally {
    await pool.end();
  }
}

setupDatabase();
