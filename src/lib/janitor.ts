import fs from "node:fs";
import path from "node:path";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "./db";
import { camera, channel, segment, storageRoot } from "./schema";
import { pickDeletions } from "./retention";
import { env } from "./env";

function absPath(rootPath: string, rel: string) {
  return path.join(rootPath, rel);
}

export function sweepCamera(cameraId: string) {
  const cam = db.select().from(camera).where(eq(camera.id, cameraId)).get();
  if (!cam) return { deleted: 0 };

  const rows = db
    .select({
      id: segment.id,
      bytes: segment.bytes,
      startedAt: segment.startedAt,
      relPath: segment.relPath,
      rootPath: storageRoot.path,
    })
    .from(segment)
    .innerJoin(channel, eq(segment.channelId, channel.id))
    .innerJoin(storageRoot, eq(segment.storageRootId, storageRoot.id))
    .where(eq(channel.cameraId, cameraId))
    .all();

  const total = rows.reduce((n, r) => n + r.bytes, 0);
  const ids = pickDeletions(
    rows.map((r) => ({
      id: r.id,
      bytes: r.bytes,
      startedAt: r.startedAt instanceof Date ? r.startedAt.getTime() : Number(r.startedAt),
    })),
    total,
    cam.quotaBytes,
  );
  if (ids.length === 0) return { deleted: 0 };

  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const id of ids) {
    const row = byId.get(id);
    if (!row) continue;
    const file = absPath(row.rootPath, row.relPath);
    try {
      fs.unlinkSync(file);
    } catch {
      /* already gone */
    }
    db.delete(segment).where(eq(segment.id, id)).run();
  }
  return { deleted: ids.length };
}

export function sweepAllCameras() {
  const cams = db.select({ id: camera.id }).from(camera).all();
  let deleted = 0;
  for (const c of cams) deleted += sweepCamera(c.id).deleted;
  return { deleted };
}

export function diskGuard() {
  const root = db.select().from(storageRoot).where(eq(storageRoot.isActive, true)).get();
  if (!root) return { deleted: 0 };
  let freePct = 100;
  try {
    const st = fs.statfsSync(root.path);
    freePct = (Number(st.bfree) / Number(st.blocks)) * 100;
  } catch {
    return { deleted: 0 };
  }
  if (freePct >= env.diskGuardFreePct) return { deleted: 0 };

  const oldest = db
    .select({
      id: segment.id,
      relPath: segment.relPath,
      rootPath: storageRoot.path,
    })
    .from(segment)
    .innerJoin(storageRoot, eq(segment.storageRootId, storageRoot.id))
    .orderBy(segment.startedAt)
    .limit(20)
    .all();

  let deleted = 0;
  for (const row of oldest) {
    try {
      fs.unlinkSync(absPath(row.rootPath, row.relPath));
    } catch {
      /* */
    }
    db.delete(segment).where(eq(segment.id, row.id)).run();
    deleted += 1;
  }
  return { deleted };
}

export function cameraUsedBytes(cameraId: string): number {
  const row = db
    .select({ n: sql<number>`coalesce(sum(${segment.bytes}), 0)` })
    .from(segment)
    .innerJoin(channel, eq(segment.channelId, channel.id))
    .where(eq(channel.cameraId, cameraId))
    .get();
  return Number(row?.n ?? 0);
}

export function bytesLast24h(cameraId: string): number {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const row = db
    .select({ n: sql<number>`coalesce(sum(${segment.bytes}), 0)` })
    .from(segment)
    .innerJoin(channel, eq(segment.channelId, channel.id))
    .where(and(eq(channel.cameraId, cameraId), gte(segment.startedAt, since)))
    .get();
  return Number(row?.n ?? 0);
}
