import { sqlite } from "./db";
import { ensureSchema } from "./migrate";
import { getActiveRoot } from "./storage";
import { seedAdmin } from "./seed-admin";
import { reconcilePaths } from "./mediamtx";
import { diskGuard, sweepAllCameras } from "./janitor";
import { reconcileDisk } from "./segments";

const INTERVAL_MS = 5 * 60 * 1000;

const g = globalThis as typeof globalThis & { __nvrJanitor?: NodeJS.Timeout };

export async function tick() {
  try {
    sweepAllCameras();
    diskGuard();
    reconcileDisk();
    await reconcilePaths();
  } catch (err) {
    console.error("worker tick", err);
  }
}

export async function startJanitor() {
  if (g.__nvrJanitor) return;
  ensureSchema(sqlite);
  getActiveRoot();
  await seedAdmin();
  await tick();
  g.__nvrJanitor = setInterval(() => {
    void tick();
  }, INTERVAL_MS);
  console.log("NVR janitor running in app process");
}
