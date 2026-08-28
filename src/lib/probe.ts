import { spawn } from "node:child_process";
import net from "node:net";
import os from "node:os";
import { discoverOnvif } from "./onvif";

export const RTSP_CANDIDATES = [
  "/live/ch00_0",
  "/live/ch00_1",
  "/live/ch01_0",
  "/live/ch01_1",
  "/onvif1",
  "/video.h264",
  "/h264_stream",
  "/11",
];

export type ProbeResult = {
  url: string;
  ok: boolean;
  videoCodec?: string;
  audioCodec?: string | null;
  width?: number;
  height?: number;
  openWithoutAuth?: boolean;
  error?: string;
  via?: "onvif" | "rtsp";
  profile?: string;
  label?: string;
  advertisedAudio?: string | null;
};

function ffprobe(url: string, timeoutMs = 8000): Promise<ProbeResult> {
  return new Promise((resolve) => {
    const args = [
      "-v",
      "error",
      "-rtsp_transport",
      "tcp",
      "-timeout",
      "5000000",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      url,
    ];
    const child = spawn("ffprobe", args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    const t = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      clearTimeout(t);
      if (code !== 0) {
        resolve({ url, ok: false, error: err.trim() || `ffprobe exited ${code}` });
        return;
      }
      try {
        const json = JSON.parse(out) as {
          streams?: { codec_type?: string; codec_name?: string; width?: number; height?: number }[];
        };
        const video = json.streams?.find((s) => s.codec_type === "video");
        const audio = json.streams?.find((s) => s.codec_type === "audio");
        resolve({
          url,
          ok: true,
          videoCodec: video?.codec_name,
          audioCodec: audio?.codec_name ?? null,
          width: video?.width,
          height: video?.height,
        });
      } catch {
        resolve({ url, ok: false, error: "unreadable ffprobe output" });
      }
    });
  });
}

export function tcpOpen(host: string, port: number, ms = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const s = net.connect({ host, port });
    const t = setTimeout(() => {
      s.destroy();
      resolve(false);
    }, ms);
    s.once("connect", () => {
      clearTimeout(t);
      s.destroy();
      resolve(true);
    });
    s.once("error", () => {
      clearTimeout(t);
      resolve(false);
    });
  });
}

export function isNvrHost(host: string): boolean {
  const h = host.trim().toLowerCase();
  if (h === "localhost" || h === "127.0.0.1" || h === "::1") return true;
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.address === host.trim()) return true;
    }
  }
  return false;
}

export function emptyHitsWarning(opts: {
  rtspOpen: boolean;
  onvif: boolean;
  port: number;
  onvifPort: number;
  host?: string;
  own?: boolean;
}): string {
  if (opts.own && opts.host) {
    return `${opts.host} is this NVR. Put the Camera IP in Host (RTSP 554 / ONVIF 8899).`;
  }
  if (!opts.rtspOpen && !opts.onvif) {
    return `Nothing on RTSP :${opts.port} or ONVIF :${opts.onvifPort}. Probe the Camera IP (RTSP 554 / ONVIF 8899), not this NVR.`;
  }
  if (!opts.rtspOpen) {
    return `ONVIF answered on :${opts.onvifPort} but RTSP :${opts.port} is closed.`;
  }
  if (opts.onvif) {
    return `ONVIF listed streams but ffprobe could not open them on :${opts.port}. Check username/password or set an RTSP path hint.`;
  }
  return `RTSP :${opts.port} is open but none of the common paths worked. Set an RTSP path hint.`;
}

function withCreds(host: string, port: number, path: string, user?: string, pass?: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (user && pass) {
    return `rtsp://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}${p}`;
  }
  return `rtsp://${host}:${port}${p}`;
}

export async function probeRtsp(opts: {
  host: string;
  port: number;
  username: string;
  password: string;
  path?: string;
  onvifPort?: number;
}): Promise<{ hits: ProbeResult[]; warning?: string; onvifPort?: number }> {
  const own = isNvrHost(opts.host);
  const rtspOpen = await tcpOpen(opts.host, opts.port);
  const onvif = await discoverOnvif(opts.host, { rtspPort: opts.port, onvifPort: opts.onvifPort });
  if (!rtspOpen && !onvif) {
    return {
      hits: [],
      warning: emptyHitsWarning({
        rtspOpen: false,
        onvif: false,
        port: opts.port,
        onvifPort: opts.onvifPort ?? 8899,
        host: opts.host,
        own,
      }),
    };
  }
  const hinted = opts.path ? [opts.path.startsWith("/") ? opts.path : `/${opts.path}`] : [];
  const onvifPaths = onvif?.profiles.map((p) => p.path) ?? [];
  const unique = [...new Set([...hinted, ...onvifPaths, ...RTSP_CANDIDATES])];
  const byPath = new Map<string, ProbeResult>();

  for (const p of unique) {
    const url = withCreds(opts.host, opts.port, p, opts.username, opts.password);
    const r = await ffprobe(url);
    if (!r.ok) continue;
    const open = await ffprobe(withCreds(opts.host, opts.port, p));
    const prof = onvif?.profiles.find((x) => x.path === p);
    byPath.set(p, {
      ...r,
      url: `rtsp://${opts.host}:${opts.port}${p}`,
      openWithoutAuth: open.ok,
      via: prof ? "onvif" : "rtsp",
      profile: prof?.token,
      label: prof
        ? `${prof.name}${prof.width && prof.height ? ` ${prof.width}x${prof.height}` : ""}`
        : undefined,
      advertisedAudio: prof?.audioEncoding ?? null,
      width: r.width ?? prof?.width,
      height: r.height ?? prof?.height,
    });
  }

  const hits = [...byPath.values()];
  hits.sort((a, b) => {
    const audio = Number(!!b.audioCodec) - Number(!!a.audioCodec);
    if (audio) return audio;
    if (a.via === "onvif" && b.via !== "onvif") return -1;
    if (b.via === "onvif" && a.via !== "onvif") return 1;
    return (b.height ?? 0) - (a.height ?? 0);
  });

  const warnings: string[] = [];
  if (hits.some((h) => h.openWithoutAuth)) {
    warnings.push("This stream is reachable without a password. Keep the camera off the public internet.");
  }
  if (onvif?.advertisedAudio && !hits.some((h) => h.audioCodec)) {
    warnings.push(
      `ONVIF :${onvif.onvifPort} lists ${onvif.audioSources || 1} audio source (AAC) but RTSP has no audio track. Recording copies RTSP as-is.`,
    );
  }
  if (hits.some((h) => /\/live\/ch01_/.test(h.url))) {
    warnings.push("Save uses Main /live/ch00_0 and Preview /live/ch00_1. Extra /live/ch01_* paths are not a second Channel.");
  }
  if (!hits.length) {
    const onvifPort = onvif?.onvifPort ?? opts.onvifPort ?? 8899;
    warnings.push(
      emptyHitsWarning({
        rtspOpen,
        onvif: !!onvif,
        port: opts.port,
        onvifPort,
        host: opts.host,
        own,
      }),
    );
  }
  return {
    hits,
    warning: warnings.length ? warnings.join(" ") : undefined,
    onvifPort: onvif?.onvifPort,
  };
}
