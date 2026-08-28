import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { camera, channel } from "@/lib/schema";
import { requireAdmin } from "@/lib/session";
import {
  openPtzSession,
  ptzContinuousMove,
  ptzGotoPreset,
  ptzHome,
  ptzStop,
} from "@/lib/onvif-ptz";

async function sessionFor(id: string) {
  const ch = db.select().from(channel).where(eq(channel.id, id)).get();
  if (!ch) return { error: NextResponse.json({ error: "not found" }, { status: 404 }) };
  const cam = db.select().from(camera).where(eq(camera.id, ch.cameraId)).get();
  if (!cam) return { error: NextResponse.json({ error: "not found" }, { status: 404 }) };
  const session = await openPtzSession(cam.host);
  return { ch, cam, session };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const found = await sessionFor(id);
  if ("error" in found && found.error) return found.error;
  const session = found.session;
  if (!session) return NextResponse.json({ available: false });
  return NextResponse.json({
    available: true,
    home: session.home,
    presets: session.presets,
  });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const found = await sessionFor(id);
  if ("error" in found && found.error) return found.error;
  if (!found.session) return NextResponse.json({ error: "PTZ not available" }, { status: 400 });
  const body = (await req.json()) as {
    op?: string;
    pan?: number;
    tilt?: number;
    zoom?: number;
    preset?: string;
  };
  try {
    if (body.op === "stop") await ptzStop(found.session);
    else if (body.op === "home") await ptzHome(found.session);
    else if (body.op === "preset") await ptzGotoPreset(found.session, body.preset ?? "");
    else if (body.op === "move") {
      await ptzContinuousMove(found.session, body.pan ?? 0, body.tilt ?? 0, body.zoom ?? 0);
    } else {
      return NextResponse.json({ error: "unknown op" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "PTZ failed" }, { status: 502 });
  }
}
