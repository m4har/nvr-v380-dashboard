import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { storageRoot } from "@/lib/schema";
import { requireAdmin, requireUser } from "@/lib/session";
import { addStorageRoot, setActiveRoot } from "@/lib/storage";
import { listDirSafe, listAllowedDirs, parentIfAllowed } from "@/lib/paths";
import { env } from "@/lib/env";
import { reconcilePaths } from "@/lib/mediamtx";
import fs from "node:fs";

function roots() {
  fs.mkdirSync(env.defaultStorageRoot, { recursive: true });
  return [...env.storageRoots, env.defaultStorageRoot];
}

export async function GET(req: Request) {
  const { error } = await requireUser();
  if (error) return error;
  const url = new URL(req.url);
  const browse = url.searchParams.get("browse");
  if (browse != null) {
    const { error: adminErr } = await requireAdmin();
    if (adminErr) return adminErr;
    const allowed = roots();
    try {
      if (!browse) {
        return NextResponse.json({
          dir: "",
          atRoot: true,
          entries: listAllowedDirs(allowed),
          roots: listAllowedDirs(allowed).map((e) => e.path),
        });
      }
      const entries = listDirSafe(browse, allowed);
      return NextResponse.json({
        dir: browse,
        atRoot: false,
        parent: parentIfAllowed(browse, allowed),
        entries,
        roots: listAllowedDirs(allowed).map((e) => e.path),
      });
    } catch (e) {
      return NextResponse.json({ error: String(e).replace(/^Error: /, "") }, { status: 400 });
    }
  }
  return NextResponse.json(db.select().from(storageRoot).all());
}

export async function POST(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = (await req.json()) as { path?: string; activateId?: string };
  if (body.activateId) {
    setActiveRoot(body.activateId);
    await reconcilePaths();
    return NextResponse.json({ ok: true });
  }
  if (!body.path) return NextResponse.json({ error: "path required" }, { status: 400 });
  try {
    const row = addStorageRoot(body.path);
    return NextResponse.json(row);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}
