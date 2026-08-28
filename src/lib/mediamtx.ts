import { eq } from "drizzle-orm";
import { db } from "./db";
import { channel, camera } from "./schema";
import { env } from "./env";
import { decryptSecret } from "./crypto";
import { getActiveRoot } from "./storage";

type MtxPathConf = {
  name?: string;
  source?: string;
  sourceOnDemand?: boolean;
  record?: boolean;
  recordPath?: string;
  rtspTransport?: string;
  rtspAnyPort?: boolean;
};

async function mtx(path: string, init?: RequestInit) {
  const res = await fetch(`${env.mtxApi}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`MediaMTX ${path} ${res.status} ${text}`);
  }
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("json")) return res.json();
  return null;
}

export async function listMtxPaths(): Promise<{ name: string; ready: boolean }[]> {
  try {
    const data = (await mtx("/v3/paths/list")) as {
      items?: { name: string; ready: boolean }[];
    };
    return data.items ?? [];
  } catch {
    return [];
  }
}

export async function listMtxPathConfs(): Promise<string[]> {
  try {
    const data = (await mtx("/v3/config/paths/list")) as { items?: { name: string }[] };
    return (data.items ?? []).map((i) => i.name);
  } catch {
    return [];
  }
}

export function recordPathFor(root: string) {
  return `${root.replace(/\/$/, "")}/%path/%Y-%m-%d_%H-%M-%S-%f`;
}

function isHevc(codec: string | null | undefined) {
  const c = (codec ?? "").toLowerCase();
  return c === "hevc" || c === "h265";
}

/** Main live path. HEVC is not transcoded (ADR 0007). Preview uses `_p` (ADR 0009). */
export function liveMtxPath(
  ch: { mtxPath: string; videoCodec?: string | null; previewUrl?: string | null },
  opts?: { preview?: boolean },
) {
  if (opts?.preview && ch.previewUrl) return previewMtxPath(ch.mtxPath);
  return ch.mtxPath;
}

export function previewMtxPath(mtxPath: string) {
  return `${mtxPath}_p`;
}

export function leftoverTranscodePath(mtxPath: string) {
  return `${mtxPath}_h264`;
}

async function upsertMtxPath(name: string, body: MtxPathConf, existing: string[]) {
  if (existing.includes(name)) {
    await mtx(`/v3/config/paths/patch/${encodeURIComponent(name)}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  } else {
    await mtx(`/v3/config/paths/add/${encodeURIComponent(name)}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }
}

export async function upsertChannelPath(ch: {
  mtxPath: string;
  recordUrl: string;
  previewUrl?: string | null;
  videoCodec: string | null;
  username?: string;
  passwordEnc?: string;
}) {
  const root = getActiveRoot();
  const source = withDecryptedRtsp(ch.recordUrl, ch.username ?? "", ch.passwordEnc ?? "");
  const existing = await listMtxPathConfs();
  await upsertMtxPath(
    ch.mtxPath,
    {
      source,
      sourceOnDemand: false,
      record: true,
      recordPath: recordPathFor(root.path),
      rtspTransport: "tcp",
      rtspAnyPort: true,
    },
    existing,
  );

  const pName = previewMtxPath(ch.mtxPath);
  if (ch.previewUrl) {
    await upsertMtxPath(
      pName,
      {
        source: withDecryptedRtsp(ch.previewUrl, ch.username ?? "", ch.passwordEnc ?? ""),
        sourceOnDemand: true,
        record: false,
        rtspTransport: "tcp",
        rtspAnyPort: true,
      },
      existing,
    );
  } else if (existing.includes(pName)) {
    await mtx(`/v3/config/paths/delete/${encodeURIComponent(pName)}`, { method: "POST" });
  }

  const leftover = leftoverTranscodePath(ch.mtxPath);
  if (existing.includes(leftover)) {
    await mtx(`/v3/config/paths/delete/${encodeURIComponent(leftover)}`, { method: "POST" });
  }
}

export async function deleteChannelPath(mtxPath: string) {
  const existing = await listMtxPathConfs();
  for (const name of [mtxPath, leftoverTranscodePath(mtxPath), previewMtxPath(mtxPath)]) {
    if (existing.includes(name)) {
      await mtx(`/v3/config/paths/delete/${encodeURIComponent(name)}`, { method: "POST" });
    }
  }
}

export async function reconcilePaths() {
  const rows = db
    .select({
      mtxPath: channel.mtxPath,
      recordUrl: channel.recordUrl,
      previewUrl: channel.previewUrl,
      videoCodec: channel.videoCodec,
      enabled: camera.enabled,
      username: camera.username,
      passwordEnc: camera.passwordEnc,
    })
    .from(channel)
    .innerJoin(camera, eq(channel.cameraId, camera.id))
    .all();

  const wanted = new Set<string>();
  for (const row of rows) {
    if (!row.enabled) continue;
    wanted.add(row.mtxPath);
    if (row.previewUrl) wanted.add(previewMtxPath(row.mtxPath));
    await upsertChannelPath({
      mtxPath: row.mtxPath,
      recordUrl: row.recordUrl,
      previewUrl: row.previewUrl,
      videoCodec: row.videoCodec,
      username: row.username,
      passwordEnc: row.passwordEnc,
    });
  }

  const existing = await listMtxPathConfs();
  for (const name of existing) {
    if (name === "all_others" || name === "") continue;
    if (!wanted.has(name)) {
      try {
        await mtx(`/v3/config/paths/delete/${encodeURIComponent(name)}`, { method: "POST" });
      } catch {
        /* path may be a default */
      }
    }
  }
}

/** MTX 1.20 validateURL: userinfo must have both non-empty user and password, or neither. */
export function embedRtspCreds(url: string, username: string, password: string): string {
  if (/^rtsps?:\/\/[^/]*@/i.test(url)) return url;
  if (!username || !password) return url;
  return url.replace(/^rtsp:\/\//i, () => `rtsp://${encodeURIComponent(username)}:${encodeURIComponent(password)}@`);
}

export function withDecryptedRtsp(
  url: string,
  username: string,
  passwordEnc: string,
): string {
  const pass = passwordEnc ? decryptSecret(passwordEnc, env.credentialKey) : "";
  return embedRtspCreds(url, username, pass);
}

export { isHevc };
