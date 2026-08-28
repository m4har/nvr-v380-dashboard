"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

type Props = {
  channelId: string;
  label: string;
  recordPath: string;
  videoCodec: string;
  camera: {
    name: string;
    host: string;
    port: number;
    username: string;
    quotaGb: number;
  };
};

export function ChannelSettings({ channelId, label, recordPath, videoCodec, camera }: Props) {
  const router = useRouter();
  const id = `ch-${channelId.slice(0, 8)}`;
  const [camName, setCamName] = useState(camera.name);
  const [host, setHost] = useState(camera.host);
  const [port, setPort] = useState(String(camera.port));
  const [username, setUsername] = useState(camera.username);
  const [password, setPassword] = useState("");
  const [quotaGb, setQuotaGb] = useState(String(camera.quotaGb));
  const [chLabel, setChLabel] = useState(label);
  const [path, setPath] = useState(recordPath);
  const [codec, setCodec] = useState(videoCodec === "hevc" || videoCodec === "h265" ? "hevc" : "h264");
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setMsg("");
    const res = await fetch(`/api/channels/${channelId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: chLabel,
        recordPath: path,
        videoCodec: codec,
        camera: {
          name: camName,
          host,
          port: Number(port),
          username,
          password: password || undefined,
          quotaGb: Number(quotaGb),
        },
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!res.ok) {
      setMsg(data.error ?? "Save failed");
      return;
    }
    setPassword("");
    setMsg("Saved");
    router.refresh();
  }

  async function remove() {
    if (!confirmRemove) {
      setConfirmRemove(true);
      setMsg("Click Remove again to confirm.");
      return;
    }
    setPending(true);
    setMsg("");
    const res = await fetch(`/api/channels/${channelId}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!res.ok) {
      setMsg(data.error ?? "Remove failed");
      setConfirmRemove(false);
      return;
    }
    router.push("/cameras");
    router.refresh();
  }

  return (
    <form className="flex max-w-[65ch] flex-col gap-4" autoComplete="off" onSubmit={save}>
      <h2 className="text-lg font-medium">Config</h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2 lg:col-span-2">
          <Label htmlFor={`${id}-cname`}>Camera name</Label>
          <Input id={`${id}-cname`} value={camName} onChange={(e) => setCamName(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-host`}>Host</Label>
          <Input id={`${id}-host`} value={host} onChange={(e) => setHost(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-port`}>Port</Label>
          <Input id={`${id}-port`} className="num" value={port} onChange={(e) => setPort(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-user`}>Username</Label>
          <Input id={`${id}-user`} autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-pass`}>Password</Label>
          <Input
            id={`${id}-pass`}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="unchanged"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-quota`}>Quota GB</Label>
          <Input id={`${id}-quota`} className="num" value={quotaGb} onChange={(e) => setQuotaGb(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-label`}>Channel label</Label>
          <Input id={`${id}-label`} value={chLabel} onChange={(e) => setChLabel(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2 lg:col-span-2">
          <Label htmlFor={`${id}-rpath`}>RTSP path</Label>
          <Input id={`${id}-rpath`} className="num" value={path} onChange={(e) => setPath(e.target.value)} />
        </div>
        <div className="flex min-w-0 flex-col gap-2 lg:col-span-2">
          <Label htmlFor={`${id}-codec`}>Video codec</Label>
          <select
            id={`${id}-codec`}
            className="h-9 w-full rounded-[8px] border border-zinc-700 bg-zinc-900 px-3 text-sm"
            value={codec}
            onChange={(e) => setCodec(e.target.value)}
          >
            <option value="h264">H.264 (required for browser live and rewind)</option>
            <option value="hevc">H.265 (recorded as-is, live and rewind unavailable)</option>
          </select>
          <p className={`text-sm text-amber-400 ${codec === "hevc" ? "" : "hidden"}`}>
            Set the Camera encoding to H.264. This dashboard does not transcode H.265.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" className="w-full sm:w-auto" pending={pending} disabled={!camName || !host || !chLabel || !path}>
          Save
        </Button>
        <Button
          type="button"
          variant="danger"
          className="w-full whitespace-normal sm:w-auto"
          pending={pending}
          onClick={remove}
        >
          {confirmRemove ? "Click again to remove" : "Remove channel"}
        </Button>
      </div>
      {msg ? <p className="text-sm text-zinc-400">{msg}</p> : null}
    </form>
  );
}
