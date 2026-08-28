"use client";

import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

type Entry = { name: string; path: string; dir: boolean };
type Root = { id: string; path: string; isActive: boolean };

export function StoragePicker() {
  const [roots, setRoots] = useState<Root[] | null>(null);
  const [dir, setDir] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [allowed, setAllowed] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const [atRoot, setAtRoot] = useState(true);
  const [parent, setParent] = useState<string | null>(null);

  async function loadRoots() {
    const res = await fetch("/api/storage");
    setRoots(await res.json());
  }

  async function browse(path: string) {
    setError("");
    const res = await fetch(`/api/storage?browse=${encodeURIComponent(path)}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Browse failed");
      return;
    }
    setDir(data.dir ?? "");
    setEntries(data.entries);
    setAllowed(data.roots ?? []);
    setAtRoot(!!data.atRoot);
    setParent(data.parent ?? null);
  }

  useEffect(() => {
    loadRoots();
    browse("");
  }, []);

  if (!roots) {
    return (
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-2">
      <section className="min-w-0">
        <h2 className="mb-3 text-lg font-medium">Storage roots</h2>
        <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
          {roots.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="num min-w-0 break-all text-zinc-300">{r.path}</span>
              {r.isActive ? (
                <span className="shrink-0 text-emerald-400">active</span>
              ) : (
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  pending={pending}
                  onClick={async () => {
                    setPending(true);
                    await fetch("/api/storage", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ activateId: r.id }),
                    });
                    setPending(false);
                    loadRoots();
                  }}
                >
                  Make active
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="min-w-0">
        <h2 className="mb-3 text-lg font-medium">Server directories</h2>
        <p className="mb-3 break-all text-sm text-zinc-500">
          Limited to folders under {allowed.length ? allowed.join(", ") : "the storage allowlist"}.
          Linux mounts such as /mnt are listed only if they exist on this machine.
        </p>
        <div className="mb-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <span className="num min-w-0 flex-1 break-all text-sm text-zinc-400">{dir}</span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => browse(atRoot ? "" : (parent ?? ""))}
              disabled={atRoot && !parent}
            >
              Up
            </Button>
            <Button
              className="w-full sm:w-auto"
              pending={pending}
              disabled={!dir}
              onClick={async () => {
                setPending(true);
                const res = await fetch("/api/storage", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ path: dir }),
                });
                const data = await res.json();
                setPending(false);
                if (!res.ok) setError(data.error ?? "Add failed");
                else loadRoots();
              }}
            >
              Use this folder
            </Button>
          </div>
        </div>
        {error ? <p className="mb-2 text-sm text-red-400">{error}</p> : null}
        <ul className="max-h-[480px] overflow-auto border-t border-zinc-800">
          {entries.length === 0 ? (
            <li className="py-3 text-sm text-zinc-500">No allowed folders exist on this machine yet.</li>
          ) : null}
          {entries.map((e) => (
            <li key={e.path}>
              <button
                type="button"
                disabled={!e.dir}
                className="flex w-full min-w-0 items-center justify-between gap-2 py-2 text-left text-sm hover:bg-zinc-900 disabled:opacity-40"
                onClick={() => e.dir && browse(e.path)}
              >
                <span className="min-w-0 break-all">{e.name}</span>
                <span className="shrink-0 text-zinc-500">{e.dir ? "dir" : "file"}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
