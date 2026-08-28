import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { camera, channel, channelEvent } from "@/lib/schema";
import { requireUser } from "@/lib/session";
import { listMtxPaths } from "@/lib/mediamtx";
import { cameraUsedBytes, bytesLast24h } from "@/lib/janitor";
import { estimateHours } from "@/lib/retention";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const live = await listMtxPaths();
  const ready = new Map(live.map((p) => [p.name, p.ready]));
  const cams = db.select().from(camera).all();
  const chans = db.select().from(channel).all();
  const events = db.select().from(channelEvent).orderBy(desc(channelEvent.at)).limit(50).all();
  return NextResponse.json({
    cameras: cams.map((c) => ({
      id: c.id,
      name: c.name,
      enabled: c.enabled,
      quotaBytes: c.quotaBytes,
      usedBytes: cameraUsedBytes(c.id),
      estimateHours: estimateHours(bytesLast24h(c.id), c.quotaBytes),
      channels: chans
        .filter((ch) => ch.cameraId === c.id)
        .map((ch) => ({
          ...ch,
          ready: ready.get(ch.mtxPath) ?? false,
        })),
    })),
    events,
  });
}
