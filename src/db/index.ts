import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

const dbPath =
  process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "raumfahrt.db");

// Singleton über HMR-Reloads hinweg (Next dev lädt Module mehrfach)
const globalForDb = globalThis as unknown as {
  __sqlite?: Database.Database;
  __migrated?: boolean;
};

function createConnection() {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  return sqlite;
}

const sqlite = globalForDb.__sqlite ?? createConnection();
globalForDb.__sqlite = sqlite;

export const db = drizzle(sqlite, { schema });

// Migrationen automatisch beim ersten Zugriff anwenden (kein manueller Schritt nötig)
if (!globalForDb.__migrated) {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (fs.existsSync(migrationsFolder)) {
    migrate(db, { migrationsFolder });
  }
  globalForDb.__migrated = true;
}

export { schema };
