import { AppShell } from "@/components/app-shell";
import { LiveGrid } from "@/components/live-grid";
import { db } from "@/lib/db";
import { camera, channel } from "@/lib/schema";
import { listMtxPaths } from "@/lib/mediamtx";

export default async function LivePage() {
  const cams = db.select().from(camera).all();
  const chans = db.select().from(channel).all();
  const live = await listMtxPaths();
  const ready = new Map(live.map((p) => [p.name, p.ready]));
  const initial = cams.map((c) => ({
    id: c.id,
    name: c.name,
    channels: chans
      .filter((ch) => ch.cameraId === c.id)
      .map((ch) => ({
        id: ch.id,
        label: ch.label,
        mtxPath: ch.mtxPath,
        audioCodec: ch.audioCodec,
        videoCodec: ch.videoCodec,
        ready: ready.get(ch.mtxPath) ?? false,
      })),
  }));

  return (
    <AppShell>
      <h1 id="nvr-live-heading">Live</h1>
      <LiveGrid initial={initial} />
    </AppShell>
  );
}
