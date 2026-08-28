"use client";

import { useMemo, useState } from "react";
import { formatInTz } from "@/lib/format";

type Span = { start: number; end: number };

export function Timeline({
  mtxPath,
  videoCodec,
  spans,
  gaps,
  from,
  to,
}: {
  mtxPath: string;
  videoCodec?: string | null;
  spans: Span[];
  gaps: Span[];
  from: number;
  to: number;
}) {
  const [cursor, setCursor] = useState(spans[0]?.start ?? from);
  const duration = 600;
  const width = to - from || 1;
  const codec = (videoCodec ?? "").toLowerCase();
  const hevc = codec === "hevc" || codec === "h265";
  const src = `/api/playback?path=${encodeURIComponent(mtxPath)}&start=${encodeURIComponent(new Date(cursor).toISOString())}&duration=${duration}&codec=${encodeURIComponent(codec)}`;

  const blocks = useMemo(
    () =>
      spans.map((s) => ({
        left: ((s.start - from) / width) * 100,
        width: ((s.end - s.start) / width) * 100,
      })),
    [spans, from, width],
  );

  return (
    <div className="flex flex-col gap-4">
      {hevc ? (
        <p className="text-sm text-amber-400">Set the Camera to H.264 for rewind. H.265 is recorded but not played here.</p>
      ) : (
        <video key={src} className="aspect-video w-full rounded-[8px] bg-black" controls src={src} />
      )}
      <p className="text-sm text-zinc-500">Click the bar to jump. Use the player controls to rewind inside the clip.</p>
      <div className="flex flex-col gap-2 text-sm text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
        <span className="num min-w-0 break-all">{formatInTz(new Date(from))}</span>
        <span className="num min-w-0 break-all">{formatInTz(new Date(cursor))}</span>
        <span className="num min-w-0 break-all">{formatInTz(new Date(to))}</span>
      </div>
      <button
        type="button"
        className="relative h-10 w-full overflow-hidden rounded-[8px] bg-zinc-900"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          setCursor(from + pct * width);
        }}
      >
        {blocks.map((b, i) => (
          <span
            key={i}
            className="absolute top-0 h-full bg-emerald-700/80"
            style={{ left: `${b.left}%`, width: `${Math.max(b.width, 0.2)}%` }}
          />
        ))}
        {gaps.map((g, i) => (
          <span
            key={`g${i}`}
            className="absolute top-0 h-full bg-zinc-800"
            style={{
              left: `${((g.start - from) / width) * 100}%`,
              width: `${((g.end - g.start) / width) * 100}%`,
            }}
          />
        ))}
        <span
          className="absolute top-0 h-full w-px bg-white"
          style={{ left: `${((cursor - from) / width) * 100}%` }}
        />
      </button>
      {hevc ? null : (
        <a className="text-sm text-emerald-400" href={src} download>
          Download this clip
        </a>
      )}
    </div>
  );
}
