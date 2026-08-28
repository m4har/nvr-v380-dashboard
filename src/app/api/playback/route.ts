import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { env } from "@/lib/env";
import { isHevc } from "@/lib/mediamtx";

export async function GET(req: Request) {
  const { error } = await requireUser();
  if (error) return error;
  const url = new URL(req.url);
  const pathName = url.searchParams.get("path");
  const start = url.searchParams.get("start");
  const duration = url.searchParams.get("duration") ?? "600";
  const codec = (url.searchParams.get("codec") ?? "").toLowerCase();
  if (!pathName || !start) {
    return NextResponse.json({ error: "path and start required" }, { status: 400 });
  }
  if (isHevc(codec)) {
    return NextResponse.json(
      { error: "H.265 rewind is not supported. Set the Camera to H.264." },
      { status: 400 },
    );
  }
  const mtx = new URL("/get", env.mtxPlayback);
  mtx.searchParams.set("path", pathName);
  mtx.searchParams.set("start", start);
  mtx.searchParams.set("duration", duration);

  const res = await fetch(mtx);
  if (!res.ok || !res.body) {
    return NextResponse.json({ error: "playback failed" }, { status: res.status });
  }
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": "video/mp4",
      "Cache-Control": "no-store",
    },
  });
}
