"use client";

import { useEffect, useState } from "react";
import { Timeline } from "./timeline";

export function ChannelReview({
  channelId,
  mtxPath,
  videoCodec,
}: {
  channelId: string;
  mtxPath: string;
  videoCodec: string | null;
}) {
  const [day, setDay] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<{ spans: { start: number; end: number }[]; gaps: { start: number; end: number }[] } | null>(
    null,
  );
  const [error, setError] = useState("");

  async function load(d: string) {
    const start = new Date(`${d}T00:00:00+07:00`).getTime();
    const end = start + 24 * 3600_000;
    const res = await fetch(`/api/channels/${channelId}/timeline?from=${start}&to=${end}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Timeline failed");
      return;
    }
    setError("");
    setData(json);
  }

  useEffect(() => {
    load(day);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:gap-3">
        Day
        <input
          type="date"
          className="h-9 w-full rounded-[8px] border border-zinc-700 bg-zinc-900 px-3 num sm:w-auto"
          value={day}
          onChange={(e) => {
            setDay(e.target.value);
            load(e.target.value);
          }}
        />
        <button type="button" className="text-left text-emerald-400 sm:text-left" onClick={() => load(day)}>
          Load
        </button>
      </label>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {data && data.spans.length === 0 ? (
        <p className="text-sm text-zinc-500">
          No finished recordings for this day yet. Segments appear after each 10-minute file closes.
        </p>
      ) : null}
      {data && data.spans.length > 0 ? (
        <Timeline
          mtxPath={mtxPath}
          videoCodec={videoCodec}
          spans={data.spans}
          gaps={data.gaps}
          from={new Date(`${day}T00:00:00+07:00`).getTime()}
          to={new Date(`${day}T00:00:00+07:00`).getTime() + 24 * 3600_000}
        />
      ) : null}
    </div>
  );
}
