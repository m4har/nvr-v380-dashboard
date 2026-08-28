import { AppShell } from "@/components/app-shell";
import { CameraForm } from "@/components/camera-form";
import { CameraList } from "@/components/camera-list";
import { UserForm } from "@/components/user-form";
import { db } from "@/lib/db";
import { camera, channel } from "@/lib/schema";
import { cameraUsedBytes, bytesLast24h } from "@/lib/janitor";
import { estimateHours } from "@/lib/retention";
import { rtspPathname } from "@/lib/rtsp";

export default function CamerasPage() {
  const cams = db.select().from(camera).all();
  const chans = db.select().from(channel).all();
  const list = cams.map((c) => ({
    id: c.id,
    name: c.name,
    host: c.host,
    quotaBytes: c.quotaBytes,
    usedBytes: cameraUsedBytes(c.id),
    estimateHours: estimateHours(bytesLast24h(c.id), c.quotaBytes),
    enabled: c.enabled,
    channels: chans
      .filter((ch) => ch.cameraId === c.id)
      .map((ch) => ({ id: ch.id, label: ch.label, path: rtspPathname(ch.recordUrl) })),
  }));

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-medium tracking-tight">Cameras</h1>
      <CameraList cameras={list} />
      <h2 className="mb-4 mt-12 text-lg font-medium">Add camera</h2>
      <CameraForm />
      <UserForm />
    </AppShell>
  );
}
