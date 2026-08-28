import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { camera, channel } from "@/lib/schema";
import { requireAdmin, requireUser } from "@/lib/session";
import { encryptSecret } from "@/lib/crypto";
import { env } from "@/lib/env";
import { upsertChannelPath, deleteChannelPath, reconcilePaths } from "@/lib/mediamtx";
import { cameraUsedBytes, bytesLast24h } from "@/lib/janitor";
import { estimateHours } from "@/lib/retention";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const cams = db.select().from(camera).all();
  const chans = db.select().from(channel).all();
  const data = cams.map((c) => {
    const used = cameraUsedBytes(c.id);
    const rate = bytesLast24h(c.id);
    return {
      ...c,
      passwordEnc: undefined,
      usedBytes: used,
      estimateHours: estimateHours(rate, c.quotaBytes),
      channels: chans.filter((ch) => ch.cameraId === c.id),
    };
  });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = (await req.json()) as {
    name: string;
    host: string;
    port?: number;
    username?: string;
    password: string;
    quotaGb?: number;
    channels: {
      label: string;
      recordPath: string;
      previewPath?: string;
      videoCodec?: string;
      audioCodec?: string | null;
      width?: number;
      height?: number;
    }[];
  };
  if (!body.name || !body.host || !body.channels?.length) {
    return NextResponse.json({ error: "name, host, and at least one channel required" }, { status: 400 });
  }
  const id = crypto.randomUUID();
  const port = body.port ?? 554;
  const username = body.username ?? "admin";
  try {
    db.insert(camera)
      .values({
        id,
        name: body.name,
        host: body.host,
        port,
        username,
        passwordEnc: encryptSecret(body.password, env.credentialKey),
        quotaBytes: Math.round((body.quotaGb ?? 10) * 1024 * 1024 * 1024),
        enabled: true,
        createdAt: new Date(),
      })
      .run();

    let i = 0;
    for (const ch of body.channels) {
      const recPath = ch.recordPath.startsWith("/") ? ch.recordPath : `/${ch.recordPath}`;
      const prev = ch.previewPath
        ? ch.previewPath.startsWith("/")
          ? ch.previewPath
          : `/${ch.previewPath}`
        : null;
      const chId = crypto.randomUUID();
      const mtxPath = `cam_${id.slice(0, 8)}_${i}`;
      const recordUrl = `rtsp://${body.host}:${port}${recPath}`;
      const previewUrl = prev ? `rtsp://${body.host}:${port}${prev}` : null;
      db.insert(channel)
        .values({
          id: chId,
          cameraId: id,
          label: ch.label || `Channel ${i + 1}`,
          mtxPath,
          recordUrl,
          previewUrl,
          videoCodec: ch.videoCodec ?? null,
          audioCodec: ch.audioCodec ?? null,
          width: ch.width ?? null,
          height: ch.height ?? null,
          createdAt: new Date(),
        })
        .run();
      await upsertChannelPath({
        mtxPath,
        recordUrl,
        previewUrl,
        videoCodec: ch.videoCodec ?? null,
        username,
        passwordEnc: encryptSecret(body.password, env.credentialKey),
      });
      i += 1;
    }
    return NextResponse.json({ id });
  } catch (e) {
    db.delete(camera).where(eq(camera.id, id)).run();
    const err = e as Error & { cause?: { code?: string } };
    const down = err.cause?.code === "ECONNREFUSED" || err.message === "fetch failed";
    return NextResponse.json(
      {
        error: down
          ? `MediaMTX is not running at ${env.mtxApi}. Start it, then save again.`
          : err.message || "Save failed",
      },
      { status: 502 },
    );
  }
}

export async function PATCH(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = (await req.json()) as {
    id: string;
    name?: string;
    quotaGb?: number;
    enabled?: boolean;
    password?: string;
  };
  const existing = db.select().from(camera).where(eq(camera.id, body.id)).get();
  if (!existing) return NextResponse.json({ error: "not found" }, { status: 404 });
  db.update(camera)
    .set({
      name: body.name ?? existing.name,
      quotaBytes:
        body.quotaGb != null ? Math.round(body.quotaGb * 1024 * 1024 * 1024) : existing.quotaBytes,
      enabled: body.enabled ?? existing.enabled,
      passwordEnc: body.password
        ? encryptSecret(body.password, env.credentialKey)
        : existing.passwordEnc,
    })
    .where(eq(camera.id, body.id))
    .run();
  await reconcilePaths();
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = (await req.json()) as { id: string };
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const chans = db.select().from(channel).where(eq(channel.cameraId, id)).all();
  for (const ch of chans) {
    try {
      await deleteChannelPath(ch.mtxPath);
    } catch {
      /* MTX path may already be gone */
    }
  }
  try {
    db.delete(camera).where(eq(camera.id, id)).run();
  } catch (e) {
    return NextResponse.json({ error: String(e).replace(/^Error: /, "") }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
