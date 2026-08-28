import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { camera, channel } from "@/lib/schema";
import { requireAdmin } from "@/lib/session";
import { encryptSecret } from "@/lib/crypto";
import { env } from "@/lib/env";
import { deleteChannelPath, reconcilePaths } from "@/lib/mediamtx";
import { rtspPathname, rtspUrl } from "@/lib/rtsp";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const ch = db.select().from(channel).where(eq(channel.id, id)).get();
  if (!ch) return NextResponse.json({ error: "not found" }, { status: 404 });
  const cam = db.select().from(camera).where(eq(camera.id, ch.cameraId)).get();
  if (!cam) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = (await req.json()) as {
    label?: string;
    recordPath?: string;
    videoCodec?: string;
    camera?: {
      name?: string;
      host?: string;
      port?: number;
      username?: string;
      password?: string;
      quotaGb?: number;
    };
  };

  const name = body.camera?.name?.trim() || cam.name;
  const host = body.camera?.host?.trim() || cam.host;
  const port = body.camera?.port ?? cam.port;
  const username = body.camera?.username?.trim() || cam.username;
  const quotaBytes =
    body.camera?.quotaGb != null
      ? Math.round(body.camera.quotaGb * 1024 * 1024 * 1024)
      : cam.quotaBytes;
  const passwordEnc =
    body.camera?.password && body.camera.password.length > 0
      ? encryptSecret(body.camera.password, env.credentialKey)
      : cam.passwordEnc;

  db.update(camera)
    .set({
      name,
      host,
      port,
      username,
      quotaBytes,
      passwordEnc,
    })
    .where(eq(camera.id, cam.id))
    .run();

  const siblings = db.select().from(channel).where(eq(channel.cameraId, cam.id)).all();
  for (const sib of siblings) {
    const path = sib.id === ch.id && body.recordPath
      ? body.recordPath.startsWith("/")
        ? body.recordPath
        : `/${body.recordPath}`
      : rtspPathname(sib.recordUrl);
    const label = sib.id === ch.id && body.label?.trim() ? body.label.trim() : sib.label;
    const videoCodec =
      body.videoCodec != null && body.videoCodec !== ""
        ? body.videoCodec
        : sib.videoCodec;
    db.update(channel)
      .set({
        label,
        recordUrl: rtspUrl(host, port, path),
        previewUrl: sib.previewUrl ? rtspUrl(host, port, rtspPathname(sib.previewUrl)) : sib.previewUrl,
        videoCodec,
      })
      .where(eq(channel.id, sib.id))
      .run();
  }

  try {
    await reconcilePaths();
  } catch (e) {
    return NextResponse.json({ error: String(e).replace(/^Error: /, "") }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await ctx.params;
  const ch = db.select().from(channel).where(eq(channel.id, id)).get();
  if (!ch) return NextResponse.json({ error: "not found" }, { status: 404 });
  const siblings = db.select().from(channel).where(eq(channel.cameraId, ch.cameraId)).all();
  try {
    if (siblings.length <= 1) {
      for (const s of siblings) {
        try {
          await deleteChannelPath(s.mtxPath);
        } catch {
          /* MTX path may already be gone */
        }
      }
      db.delete(camera).where(eq(camera.id, ch.cameraId)).run();
      return NextResponse.json({ ok: true, removed: "camera" });
    }
    try {
      await deleteChannelPath(ch.mtxPath);
    } catch {
      /* MTX path may already be gone */
    }
    db.delete(channel).where(eq(channel.id, id)).run();
    return NextResponse.json({ ok: true, removed: "channel" });
  } catch (e) {
    return NextResponse.json({ error: String(e).replace(/^Error: /, "") }, { status: 502 });
  }
}
