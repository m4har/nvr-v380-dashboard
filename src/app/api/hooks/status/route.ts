import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { channel, channelEvent } from "@/lib/schema";

function authorized(req: Request) {
  const hdr = req.headers.get("authorization") ?? "";
  const token = hdr.replace(/^Bearer\s+/i, "");
  const q = new URL(req.url).searchParams.get("secret");
  return token === env.hookSecret || q === env.hookSecret;
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({} as Record<string, string>));
  const mtxPath = String(body.path ?? url.searchParams.get("path") ?? "");
  const type = String(body.type ?? url.searchParams.get("type") ?? "online");
  const ch = db.select().from(channel).where(eq(channel.mtxPath, mtxPath)).get();
  if (!ch) return NextResponse.json({ ok: false });
  db.insert(channelEvent)
    .values({
      id: crypto.randomUUID(),
      channelId: ch.id,
      type: type === "offline" ? "offline" : "online",
      at: new Date(),
    })
    .run();
  return NextResponse.json({ ok: true });
}
