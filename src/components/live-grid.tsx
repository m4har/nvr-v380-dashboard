"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { WebrtcPlayer } from "./webrtc-player";

type Channel = {
  id: string;
  label: string;
  mtxPath: string;
  audioCodec: string | null;
  videoCodec: string | null;
  ready?: boolean;
};

type Camera = {
  id: string;
  name: string;
  channels: Channel[];
};

function isHevc(codec: string | null | undefined) {
  const c = (codec ?? "").toLowerCase();
  return c === "hevc" || c === "h265";
}

export function LiveGrid({ initial }: { initial: Camera[] }) {
  const [cams, setCams] = useState(initial);

  useEffect(() => {
    const t = setInterval(() => {
      fetch("/api/health")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.cameras)) setCams(d.cameras);
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(t);
  }, []);

  const tiles = cams.flatMap((cam) =>
    cam.channels.map((ch) => ({ cam: cam.name, ch })),
  );

  if (tiles.length === 0) {
    return (
      <p className="px-4 py-8 text-zinc-400">
        No cameras yet. <Link href="/cameras">Add a camera</Link> after enabling RTSP on the device.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-px bg-zinc-950 md:grid-cols-2">
      {tiles.map(({ cam, ch }) => {
        const hevc = isHevc(ch.videoCodec);
        const offline = !ch.ready;
        return (
          <article
            key={ch.id}
            className={cn("relative min-w-0 bg-black", tiles.length === 1 && "md:col-span-2")}
          >
            <div className="aspect-video">
              {hevc ? (
                <p className="flex h-full items-center justify-center px-4 text-center text-sm text-zinc-400">
                  Set the Camera to H.264 for live view.
                </p>
              ) : (
                <WebrtcPlayer channelId={ch.id} offline={offline} preview />
              )}
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent p-2">
              <div className="min-w-0">
                <Link
                  href={`/channels/${ch.id}`}
                  className="pointer-events-auto block truncate text-xs font-medium text-zinc-100 hover:text-emerald-300"
                >
                  {cam} {ch.label}
                </Link>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge tone={ch.ready ? "emerald" : "red"}>{ch.ready ? "live" : "offline"}</Badge>
                  {!ch.audioCodec ? <Badge tone="amber">no audio</Badge> : null}
                </div>
              </div>
              <Link
                href={`/channels/${ch.id}`}
                className="pointer-events-auto shrink-0 text-xs text-emerald-400 hover:text-emerald-300"
              >
                Config
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
