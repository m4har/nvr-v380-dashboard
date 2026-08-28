import { eq } from "drizzle-orm";
import { db } from "./db";
import { storageRoot } from "./schema";
import { env } from "./env";
import { resolveUnderAllowlist } from "./paths";
import fs from "node:fs";

export function getActiveRoot() {
  const row = db.select().from(storageRoot).where(eq(storageRoot.isActive, true)).get();
  if (row) return row;
  const path = env.defaultStorageRoot;
  fs.mkdirSync(path, { recursive: true });
  const id = crypto.randomUUID();
  const now = new Date();
  db.insert(storageRoot)
    .values({ id, path, isActive: true, addedAt: now })
    .run();
  return { id, path, isActive: true, addedAt: now };
}

export function addStorageRoot(inputPath: string) {
  const resolved = resolveUnderAllowlist(inputPath, [
    ...env.storageRoots,
    env.defaultStorageRoot,
  ]);
  fs.mkdirSync(resolved, { recursive: true });
  const existing = db.select().from(storageRoot).where(eq(storageRoot.path, resolved)).get();
  if (existing) return existing;
  const row = {
    id: crypto.randomUUID(),
    path: resolved,
    isActive: false,
    addedAt: new Date(),
  };
  db.insert(storageRoot).values(row).run();
  return row;
}

export function setActiveRoot(id: string) {
  db.update(storageRoot).set({ isActive: false }).run();
  db.update(storageRoot).set({ isActive: true }).where(eq(storageRoot.id, id)).run();
}
