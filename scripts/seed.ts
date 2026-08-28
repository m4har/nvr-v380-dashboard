import { ensureSchema } from "../src/lib/migrate";
import { seedAdmin } from "../src/lib/seed-admin";
import { getActiveRoot } from "../src/lib/storage";
import { sqlite } from "../src/lib/db";

async function main() {
  ensureSchema(sqlite);
  getActiveRoot();
  await seedAdmin();
  console.log("seeded");
}

main();
