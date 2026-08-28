import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { WebrtcPlayer } from "@/components/webrtc-player";
import { ChannelReview } from "@/components/channel-review";
import { ChannelSettings } from "@/components/channel-settings";
import { PtzPad } from "@/components/ptz-pad";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { camera, channel } from "@/lib/schema";
import { getSessionUser } from "@/lib/session";
import { rtspPathname } from "@/lib/rtsp";
import { isHevc, listMtxPaths } from "@/lib/mediamtx";

export default async function ChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ch = db.select().from(channel).where(eq(channel.id, id)).get();
  if (!ch) notFound();
  const cam = db.select().from(camera).where(eq(camera.id, ch.cameraId)).get();
  const user = await getSessionUser();
  const live = await listMtxPaths();
  const ready = live.find((p) => p.name === ch.mtxPath)?.ready ?? false;

  return (
    <AppShell>
      <div className="bg-black">
        <div className="aspect-video">
          {isHevc(ch.videoCodec) ? (
            <p className="flex h-full items-center justify-center px-4 text-center text-sm text-zinc-400">
              Set the Camera to H.264 for live view. Recording still copies the stream as-is.
            </p>
          ) : (
            <WebrtcPlayer channelId={ch.id} offline={!ready} />
          )}
        </div>
      </div>
      <div className="mt-4 flex min-w-0 flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-3">
        <h1 className="text-xl font-medium tracking-tight md:text-2xl">
          {cam?.name} {ch.label}
        </h1>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge tone={ready ? "emerald" : "red"}>{ready ? "live" : "offline"}</Badge>
          {!ch.audioCodec ? <Badge tone="amber">no audio</Badge> : null}
          {isHevc(ch.videoCodec) ? <Badge tone="amber">set Camera to H.264</Badge> : null}
          <span className="num text-sm text-zinc-500">
            {ch.width}x{ch.height} {ch.videoCodec}
          </span>
        </div>
      </div>
      {user?.role === "admin" ? <PtzPad channelId={ch.id} /> : null}
      {user?.role === "admin" && cam ? (
        <div className="mt-10">
          <ChannelSettings
            channelId={ch.id}
            label={ch.label}
            recordPath={rtspPathname(ch.recordUrl)}
            videoCodec={ch.videoCodec ?? "h264"}
            camera={{
              name: cam.name,
              host: cam.host,
              port: cam.port,
              username: cam.username,
              quotaGb: Math.round((cam.quotaBytes / (1024 * 1024 * 1024)) * 10) / 10,
            }}
          />
        </div>
      ) : null}
      <h2 className="mb-4 mt-10 text-lg font-medium">Recordings</h2>
      <ChannelReview channelId={ch.id} mtxPath={ch.mtxPath} videoCodec={ch.videoCodec} />
    </AppShell>
  );
}
