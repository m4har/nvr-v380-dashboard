import { eq, and, gte, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { channel, segment } from "@/lib/schema";
import { requireUser } from "@/lib/session";
import { findGaps } from "@/lib/timeline";
import { scanChannelRecordings } from "@/lib/segments";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireUser();
  if (error) return error;
  const { id } = await ctx.params;
  const ch = db.select().from(channel).where(eq(channel.id, id)).get();
  if (!ch) return NextResponse.json({ error: "not found" }, { status: 404 });
  scanChannelRecordings(ch.mtxPath);
  const url = new URL(req.url);
  const from = Number(url.searchParams.get("from") ?? Date.now() - 24 * 3600_000);
  const to = Number(url.searchParams.get("to") ?? Date.now());
  const fromDate = new Date(from);
  const toDate = new Date(to);
  const rows = db
    .select()
    .from(segment)
    .where(and(eq(segment.channelId, id), gte(segment.startedAt, fromDate), lte(segment.startedAt, toDate)))
    .all();
  const spans = rows.map((r) => {
    const start = r.startedAt instanceof Date ? r.startedAt.getTime() : Number(r.startedAt);
    return { start, end: start + r.durationSec * 1000, bytes: r.bytes };
  });
  return NextResponse.json({
    mtxPath: ch.mtxPath,
    spans,
    gaps: findGaps(spans, from, to),
  });
}
