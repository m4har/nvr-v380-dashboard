export function rtspPathname(url: string): string {
  try {
    return new URL(url.replace(/^rtsps?:/i, "http:")).pathname || "/";
  } catch {
    return "/";
  }
}

export function rtspUrl(host: string, port: number, path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `rtsp://${host}:${port}${p}`;
}
