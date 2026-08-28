import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { channel } from "@/lib/schema";
import { requireUser } from "@/lib/session";
import { env } from "@/lib/env";
import { liveMtxPath } from "@/lib/mediamtx";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireUser();
  if (error) return error;
  const { id } = await ctx.params;
  const ch = db.select().from(channel).where(eq(channel.id, id)).get();
  if (!ch) return NextResponse.json({ error: "not found" }, { status: 404 });
  const preview = new URL(req.url).searchParams.get("preview") === "1";
  const pathName = liveMtxPath(ch, { preview });
  const sdp = await req.text();
  const res = await fetch(`${env.mtxWebrtc}/${pathName}/whep`, {
    method: "POST",
    headers: { "Content-Type": "application/sdp" },
    body: sdp,
  });
  const answer = await res.text();
  return new NextResponse(answer, {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/sdp",
      Location: res.headers.get("location") ?? "",
    },
  });
}
