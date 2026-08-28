import { ensureSchema } from "./migrate";
import { getActiveRoot } from "./storage";
import { seedAdmin } from "./seed-admin";
import { sqlite } from "./db";
import { startJanitor } from "./janitor-loop";

let started = false;

export async function boot() {
  if (started) return;
  started = true;
  ensureSchema(sqlite);
  getActiveRoot();
  await seedAdmin();
  await startJanitor();
}
