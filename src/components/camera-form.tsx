"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { pairMainPreview } from "@/lib/pair-streams";
import { rtspPathname } from "@/lib/rtsp";

type Hit = {
  url: string;
  ok: boolean;
  videoCodec?: string;
  audioCodec?: string | null;
  width?: number;
  height?: number;
  openWithoutAuth?: boolean;
  via?: "onvif" | "rtsp";
  profile?: string;
  label?: string;
  advertisedAudio?: string | null;
};

async function errorMessage(res: Response, fallback: string) {
  const text = await res.text();
  try {
    const data = JSON.parse(text) as { error?: string };
    if (data.error) return data.error;
  } catch {
    /* empty or HTML error page */
  }
  return text.trim() || fallback;
}

function hitRole(url: string, pair: ReturnType<typeof pairMainPreview>) {
  if (!pair) return "";
  if (url === pair.main.url) return "Main · record";
  if (pair.preview && url === pair.preview.url) return "Preview · live grid";
  return "";
}

export function CameraForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("554");
  const [onvifPort, setOnvifPort] = useState("8899");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [quotaGb, setQuotaGb] = useState("10");
  const [pathHint, setPathHint] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [warning, setWarning] = useState<string>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [probing, setProbing] = useState(false);

  async function probe() {
    setProbing(true);
    setPending(true);
    setError("");
    const res = await fetch("/api/cameras/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host,
        port: Number(port),
        onvifPort: Number(onvifPort) || 8899,
        username,
        password,
        path: pathHint || undefined,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      hits?: Hit[];
      warning?: string;
    };
    setPending(false);
    setProbing(false);
    if (!res.ok) {
      setError(data.error ?? "Probe failed");
      return;
    }
    setHits(data.hits ?? []);
    setWarning(data.warning);
  }

  async function save() {
    const pair = pairMainPreview(hits);
    if (!pair) {
      setError("Test connection first");
      return;
    }
    setPending(true);
    const res = await fetch("/api/cameras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        host,
        port: Number(port),
        username,
        password,
        quotaGb: Number(quotaGb),
        channels: [
          {
            label: "Main",
            recordPath: rtspPathname(pair.main.url),
            previewPath: pair.preview ? rtspPathname(pair.preview.url) : undefined,
            videoCodec: pair.main.videoCodec,
            audioCodec: pair.main.audioCodec,
            width: pair.main.width,
            height: pair.main.height,
          },
        ],
      }),
    });
    setPending(false);
    if (!res.ok) {
      setError(await errorMessage(res, "Save failed"));
      return;
    }
    router.push("/live");
    router.refresh();
  }

  const pair = pairMainPreview(hits);

  return (
    <form className="flex max-w-xl min-w-0 flex-col gap-5" autoComplete="off">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="host">Host</Label>
          <Input id="host" value={host} onChange={(e) => setHost(e.target.value)} placeholder="192.168.1.12" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="port">RTSP port</Label>
          <Input id="port" className="num" value={port} onChange={(e) => setPort(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="onvifport">ONVIF port</Label>
          <Input id="onvifport" className="num" value={onvifPort} onChange={(e) => setOnvifPort(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="user">Username</Label>
          <Input id="user" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pass">Password</Label>
          <Input id="pass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quota">Quota GB</Label>
          <Input id="quota" className="num" value={quotaGb} onChange={(e) => setQuotaGb(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="path">RTSP path hint (optional)</Label>
          <Input id="path" value={pathHint} onChange={(e) => setPathHint(e.target.value)} placeholder="/live/ch00_0" />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={probe} pending={pending} disabled={!host}>
          {probing ? "Testing connection" : "Test connection"}
        </Button>
        <Button type="button" className="w-full sm:w-auto" onClick={save} pending={pending} disabled={!name || !pair}>
          Save camera
        </Button>
      </div>
      {warning ? <p className="text-sm text-amber-300">{warning}</p> : null}
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {hits.length === 0 && !warning ? (
        <p className="text-sm text-zinc-500">
          Run a test. Save records Main (/live/ch00_0) and uses Preview (/live/ch00_1) on the live grid.
        </p>
      ) : hits.length === 0 ? null : (
        <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
          {hits.map((h) => {
            const role = hitRole(h.url, pair);
            return (
              <li key={h.url} className="min-w-0 py-3 text-sm">
                <div className="num break-all text-zinc-200">{h.url.replace(/^rtsp:\/\//, "")}</div>
                <div className="text-zinc-500">
                  {role ? `${role} · ` : ""}
                  {h.via === "onvif" ? `${h.profile ?? "ONVIF"} · ` : "RTSP · "}
                  {h.width}x{h.height} {h.videoCodec}
                  {h.audioCodec ? ` ${h.audioCodec}` : " no audio"}
                  {h.advertisedAudio && !h.audioCodec ? ` (ONVIF ${h.advertisedAudio})` : ""}
                  {h.openWithoutAuth ? " open without password" : ""}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}
