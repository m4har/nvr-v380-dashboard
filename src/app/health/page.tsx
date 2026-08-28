import { desc } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { camera, channel, channelEvent } from "@/lib/schema";
import { listMtxPaths } from "@/lib/mediamtx";
import { cameraUsedBytes, bytesLast24h } from "@/lib/janitor";
import { estimateHours } from "@/lib/retention";
import { formatBytes, formatInTz } from "@/lib/format";

export default async function HealthPage() {
  const live = await listMtxPaths();
  const ready = new Map(live.map((p) => [p.name, p.ready]));
  const cams = db.select().from(camera).all();
  const chans = db.select().from(channel).all();
  const events = db.select().from(channelEvent).orderBy(desc(channelEvent.at)).limit(40).all();
  const chById = new Map(chans.map((c) => [c.id, c]));

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-medium tracking-tight">Health</h1>
      <div className="flex flex-col gap-8">
        {cams.map((c) => {
          const used = cameraUsedBytes(c.id);
          const est = estimateHours(bytesLast24h(c.id), c.quotaBytes);
          return (
            <section key={c.id}>
              <div className="mb-2 flex flex-wrap items-baseline gap-3">
                <h2 className="text-lg font-medium">{c.name}</h2>
                <span className="num text-sm text-zinc-400">
                  {formatBytes(used)} / {formatBytes(c.quotaBytes)}
                </span>
                <span className="num text-sm text-zinc-500">
                  {est == null ? "rate unknown" : `~${est.toFixed(1)} h hold`}
                </span>
              </div>
              <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
                {chans
                  .filter((ch) => ch.cameraId === c.id)
                  .map((ch) => (
                    <li key={ch.id} className="flex min-w-0 flex-col gap-1 py-2 text-sm sm:flex-row sm:items-center sm:gap-3">
                      <span>{ch.label}</span>
                      <span className="num text-zinc-500">{ch.videoCodec ?? "unknown"}</span>
                      <Badge tone={ready.get(ch.mtxPath) ? "emerald" : "red"}>
                        {ready.get(ch.mtxPath) ? "online" : "offline"}
                      </Badge>
                      <span className="num min-w-0 break-all text-zinc-500">{ch.mtxPath}</span>
                    </li>
                  ))}
              </ul>
            </section>
          );
        })}
        <section>
          <h2 className="mb-2 text-lg font-medium">Recent events</h2>
          <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
            {events.map((e) => (
              <li key={e.id} className="flex min-w-0 flex-col gap-1 py-2 text-sm sm:flex-row sm:gap-4">
                <span className="num shrink-0 text-zinc-500">{formatInTz(e.at instanceof Date ? e.at : new Date(e.at))}</span>
                <span className="min-w-0 break-all">{chById.get(e.channelId)?.label ?? e.channelId}</span>
                <span>{e.type}</span>
              </li>
            ))}
            {events.length === 0 ? <li className="py-2 text-sm text-zinc-500">No events yet.</li> : null}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
