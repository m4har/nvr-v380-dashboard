import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { channel, segment, storageRoot } from "./schema";
import { getActiveRoot } from "./storage";

function parseDuration(raw: string): number {
  const n = Number(raw.replace(/s$/, ""));
  if (!Number.isNaN(n) && n > 0) return Math.round(n);
  return 600;
}

function parseStartFromFilename(filePath: string): Date {
  const base = path.basename(filePath);
  const m = base.match(/^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})/);
  if (m) {
    return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`);
  }
  return new Date();
}

export function indexSegment(opts: { mtxPath: string; segmentPath: string; duration: string }) {
  const ch = db.select().from(channel).where(eq(channel.mtxPath, opts.mtxPath)).get();
  if (!ch) return { ok: false, error: "unknown path" };

  let bytes = 0;
  try {
    bytes = fs.statSync(opts.segmentPath).size;
  } catch {
    return { ok: false, error: "stat failed" };
  }

  const roots = db.select().from(storageRoot).all();
  let root = roots.find((r) => opts.segmentPath.startsWith(r.path.replace(/\/$/, "") + "/"));
  if (!root) root = getActiveRoot();

  const rel = path.relative(root.path, opts.segmentPath);
  const exists = db
    .select()
    .from(segment)
    .where(eq(segment.relPath, rel))
    .get();
  if (exists) return { ok: true, duplicate: true };

  db.insert(segment)
    .values({
      id: crypto.randomUUID(),
      channelId: ch.id,
      storageRootId: root.id,
      relPath: rel,
      startedAt: parseStartFromFilename(opts.segmentPath),
      durationSec: parseDuration(opts.duration),
      bytes,
    })
    .run();
  return { ok: true };
}

export function scanChannelRecordings(mtxPath: string) {
  const ch = db.select().from(channel).where(eq(channel.mtxPath, mtxPath)).get();
  if (!ch) return 0;
  const root = getActiveRoot();
  const dir = path.join(root.path, mtxPath);
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".mp4")) continue;
    const result = indexSegment({
      mtxPath,
      segmentPath: path.join(dir, name),
      duration: "600s",
    });
    if (result.ok && !("duplicate" in result && result.duplicate)) n += 1;
  }
  return n;
}

export function reconcileDisk() {
  const rows = db
    .select({
      id: segment.id,
      relPath: segment.relPath,
      rootPath: storageRoot.path,
    })
    .from(segment)
    .innerJoin(storageRoot, eq(segment.storageRootId, storageRoot.id))
    .all();
  let removed = 0;
  for (const row of rows) {
    const file = path.join(row.rootPath, row.relPath);
    if (!fs.existsSync(file)) {
      db.delete(segment).where(eq(segment.id, row.id)).run();
      removed += 1;
    }
  }
  return { removed };
}
