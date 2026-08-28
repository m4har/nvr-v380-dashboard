import { rtspPathname } from "./rtsp";

/** One Channel: Main `/live/ch00_0`, Preview `/live/ch00_1`. Does not pair `ch01_*`. */
export function pairMainPreview<T extends { url: string; height?: number }>(
  hits: T[],
): { main: T; preview: T | null } | null {
  if (!hits.length) return null;
  const byPath = new Map(hits.map((h) => [rtspPathname(h.url), h]));
  const ch00 = [...byPath.entries()].filter(([p]) => /^\/live\/ch00_\d+$/.test(p));
  const main =
    byPath.get("/live/ch00_0") ??
    ch00.sort((a, b) => (b[1].height ?? 0) - (a[1].height ?? 0))[0]?.[1] ??
    [...hits].sort((a, b) => (b.height ?? 0) - (a.height ?? 0))[0];
  if (!main) return null;
  const preview = byPath.get("/live/ch00_1");
  if (!preview || rtspPathname(preview.url) === rtspPathname(main.url)) {
    return { main, preview: null };
  }
  return { main, preview };
}
