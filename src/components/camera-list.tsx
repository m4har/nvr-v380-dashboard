"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatBytes } from "@/lib/format";
import { Button } from "./ui/button";

type ChannelRow = { id: string; label: string; path: string };

type Row = {
  id: string;
  name: string;
  host: string;
  quotaBytes: number;
  usedBytes: number;
  estimateHours: number | null;
  enabled: boolean;
  channels: ChannelRow[];
};

export function CameraList({ cameras }: { cameras: Row[] }) {
  const router = useRouter();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (cameras.length === 0) return <p className="mb-8 text-sm text-zinc-500">None configured.</p>;

  async function removeCamera(id: string) {
    if (confirmId !== id) {
      setConfirmId(id);
      setError("");
      return;
    }
    setPending(true);
    setError("");
    const res = await fetch("/api/cameras", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    setConfirmId(null);
    if (!res.ok) {
      setError(data.error ?? "Remove failed");
      return;
    }
    router.refresh();
  }

  async function removeChannel(id: string) {
    if (confirmId !== id) {
      setConfirmId(id);
      setError("");
      return;
    }
    setPending(true);
    setError("");
    const res = await fetch(`/api/channels/${id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    setConfirmId(null);
    if (!res.ok) {
      setError(data.error ?? "Remove failed");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mb-8 min-w-0">
      {error ? <p className="mb-3 text-sm text-red-400">{error}</p> : null}
      <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
        {cameras.map((c) => (
          <li key={c.id} className="py-4">
            <div className="flex min-w-0 flex-col gap-2">
              <div className="font-medium">{c.name}</div>
              <div className="num break-all text-sm text-zinc-400">{c.host}</div>
              <div className="num text-sm text-zinc-400">
                {formatBytes(c.usedBytes)} / {formatBytes(c.quotaBytes)}
              </div>
              <div className="num text-sm text-zinc-500">
                {c.estimateHours == null ? "rate unknown" : `~${c.estimateHours.toFixed(1)} h at current rate`}
              </div>
              <div className="grid grid-cols-2 gap-2 md:max-w-xs">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  pending={pending}
                  onClick={async () => {
                    setPending(true);
                    await fetch("/api/cameras", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: c.id, enabled: !c.enabled }),
                    });
                    setPending(false);
                    router.refresh();
                  }}
                >
                  {c.enabled ? "Disable" : "Enable"}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  className="w-full"
                  pending={pending}
                  onClick={() => removeCamera(c.id)}
                >
                  {confirmId === c.id ? "Click again to remove" : "Remove"}
                </Button>
              </div>
            </div>
            <ul className="mt-3 flex flex-col gap-3">
              {(c.channels ?? []).length === 0 ? (
                <li className="text-sm text-zinc-500">No channels</li>
              ) : (
                (c.channels ?? []).map((ch) => (
                  <li key={ch.id} className="flex min-w-0 flex-col gap-2 border-t border-zinc-800 pt-3">
                    <Link href={`/channels/${ch.id}`} className="text-zinc-200 hover:text-emerald-400">
                      {ch.label}
                    </Link>
                    <span className="num break-all text-sm text-zinc-500">{ch.path}</span>
                    <Button
                      type="button"
                      variant="danger"
                      className="w-full sm:w-auto"
                      pending={pending}
                      onClick={() => removeChannel(ch.id)}
                    >
                      {confirmId === ch.id ? "Click again to remove" : "Remove"}
                    </Button>
                  </li>
                ))
              )}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
