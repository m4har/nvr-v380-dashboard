import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { channel } from "@/lib/schema";
import { indexSegment } from "@/lib/segments";
import { sweepCamera } from "@/lib/janitor";

function authorized(req: Request) {
  const hdr = req.headers.get("authorization") ?? "";
  const token = hdr.replace(/^Bearer\s+/i, "");
  const q = new URL(req.url).searchParams.get("secret");
  return token === env.hookSecret || q === env.hookSecret;
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json()) as {
    path: string;
    segmentPath: string;
    duration?: string;
  };
  const result = indexSegment({
    mtxPath: body.path,
    segmentPath: body.segmentPath,
    duration: body.duration ?? "600s",
  });
  const ch = db.select().from(channel).where(eq(channel.mtxPath, body.path)).get();
  if (ch) sweepCamera(ch.cameraId);
  return NextResponse.json(result);
}
