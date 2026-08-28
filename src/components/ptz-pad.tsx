"use client";

import { useEffect, useRef, useState } from "react";
import { CaretDown, CaretLeft, CaretRight, CaretUp, House, MagnifyingGlassMinus, MagnifyingGlassPlus } from "@phosphor-icons/react";
import { Button } from "./ui/button";

type Info = { available: boolean; home: boolean; presets: { token: string; name: string }[] };

export function PtzPad({ channelId }: { channelId: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [msg, setMsg] = useState("");
  const moving = useRef(false);

  useEffect(() => {
    fetch(`/api/channels/${channelId}/ptz`)
      .then((r) => r.json())
      .then((d: Info) => setInfo(d))
      .catch(() => setInfo({ available: false, home: false, presets: [] }));
  }, [channelId]);

  async function send(body: Record<string, unknown>) {
    const res = await fetch(`/api/channels/${channelId}/ptz`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) setMsg(data.error ?? "PTZ failed");
    else setMsg("");
  }

  function hold(pan: number, tilt: number, zoom: number) {
    return {
      onPointerDown: (e: React.PointerEvent) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        moving.current = true;
        void send({ op: "move", pan, tilt, zoom });
      },
      onPointerUp: () => {
        moving.current = false;
        void send({ op: "stop" });
      },
      onPointerCancel: () => {
        moving.current = false;
        void send({ op: "stop" });
      },
    };
  }

  if (!info?.available) return null;

  const pad = "size-9 p-0";

  return (
    <section className="mt-8 max-w-[65ch]">
      <h2 className="mb-3 text-lg font-medium">PTZ</h2>
      <div className="flex flex-wrap items-start gap-6">
        <div className="grid grid-cols-3 gap-1">
          <span />
          <Button type="button" variant="outline" className={pad} aria-label="Tilt up" {...hold(0, 0.4, 0)}>
            <CaretUp className="size-4" />
          </Button>
          <span />
          <Button type="button" variant="outline" className={pad} aria-label="Pan left" {...hold(-0.4, 0, 0)}>
            <CaretLeft className="size-4" />
          </Button>
          <Button type="button" variant="outline" className={pad} aria-label="Home" disabled={!info.home} onClick={() => void send({ op: "home" })}>
            <House className="size-4" />
          </Button>
          <Button type="button" variant="outline" className={pad} aria-label="Pan right" {...hold(0.4, 0, 0)}>
            <CaretRight className="size-4" />
          </Button>
          <span />
          <Button type="button" variant="outline" className={pad} aria-label="Tilt down" {...hold(0, -0.4, 0)}>
            <CaretDown className="size-4" />
          </Button>
          <span />
        </div>
        <div className="flex flex-col gap-1">
          <Button type="button" variant="outline" className={pad} aria-label="Zoom in" {...hold(0, 0, 0.4)}>
            <MagnifyingGlassPlus className="size-4" />
          </Button>
          <Button type="button" variant="outline" className={pad} aria-label="Zoom out" {...hold(0, 0, -0.4)}>
            <MagnifyingGlassMinus className="size-4" />
          </Button>
        </div>
      </div>
      {info.presets.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {info.presets.map((p) => (
            <Button key={p.token} type="button" variant="outline" onClick={() => void send({ op: "preset", preset: p.token })}>
              {p.name}
            </Button>
          ))}
        </div>
      ) : null}
      {msg ? <p className="mt-2 text-sm text-zinc-400">{msg}</p> : null}
    </section>
  );
}
