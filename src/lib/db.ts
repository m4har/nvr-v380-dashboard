import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import { env } from "./env";
import { ensureSchema } from "./migrate";

const dir = path.dirname(path.resolve(env.sqlitePath));
if (process.env.NEXT_PHASE !== "phase-production-build") {
  fs.mkdirSync(dir, { recursive: true });
}

const sqlite = new Database(
  process.env.NEXT_PHASE === "phase-production-build" ? ":memory:" : env.sqlitePath,
  { timeout: 10000 },
);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 5000");

export const db = drizzle(sqlite, { schema });
export { sqlite };

if (process.env.NEXT_PHASE !== "phase-production-build") {
  ensureSchema(sqlite);
}
