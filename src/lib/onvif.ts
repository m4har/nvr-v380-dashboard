export const DEFAULT_ONVIF_PORT = 8899;
const ONVIF_PORTS = [8899, 8080];

function envelope(inner: string) {
  return `<?xml version="1.0" encoding="UTF-8"?><s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"><s:Body>${inner}</s:Body></s:Envelope>`;
}

export async function soap(url: string, action: string, inner: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers: {
        "Content-Type": "application/soap+xml; charset=utf-8",
        SOAPAction: `"${action}"`,
      },
      body: envelope(inner),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export function parseMediaXAddr(xml: string): string | null {
  const m = xml.match(/<tt:Media>[\s\S]*?<tt:XAddr>([^<]+)<\/tt:XAddr>/i);
  return m?.[1]?.trim() ?? null;
}

export function parsePtzXAddr(xml: string): string | null {
  const m = xml.match(/<tt:PTZ>[\s\S]*?<tt:XAddr>([^<]+)<\/tt:XAddr>/i);
  return m?.[1]?.trim() ?? null;
}

export function clampPtzAxis(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(-1, Math.min(1, n));
}

export type OnvifProfile = {
  token: string;
  name: string;
  width?: number;
  height?: number;
  videoEncoding?: string;
  audioEncoding?: string | null;
  hasPtz: boolean;
  path: string;
};

export function parseProfiles(xml: string): Omit<OnvifProfile, "path">[] {
  const out: Omit<OnvifProfile, "path">[] = [];
  for (const m of xml.matchAll(/<(?:trt:)?Profiles\b([^>]*)>([\s\S]*?)<\/(?:trt:)?Profiles>/gi)) {
    const token = m[1].match(/\btoken="([^"]+)"/i)?.[1];
    if (!token) continue;
    const inner = m[2];
    const name = inner.match(/<tt:Name>([^<]+)<\/tt:Name>/i)?.[1]?.trim() ?? token;
    const venc = inner.match(
      /<tt:VideoEncoderConfiguration\b[\s\S]*?<tt:Encoding>([^<]+)<\/tt:Encoding>/i,
    )?.[1];
    const aenc = inner.match(
      /<tt:AudioEncoderConfiguration\b[\s\S]*?<tt:Encoding>([^<]+)<\/tt:Encoding>/i,
    )?.[1];
    const w = inner.match(/<tt:Width>(\d+)<\/tt:Width>/i);
    const h = inner.match(/<tt:Height>(\d+)<\/tt:Height>/i);
    out.push({
      token,
      name,
      width: w ? Number(w[1]) : undefined,
      height: h ? Number(h[1]) : undefined,
      videoEncoding: venc?.trim(),
      audioEncoding: aenc?.trim() ?? null,
      hasPtz: /<tt:PTZConfiguration\b/i.test(inner),
    });
  }
  return out;
}

export function parseProfileTokens(xml: string): string[] {
  return parseProfiles(xml).map((p) => p.token);
}

export function parseAdvertisedAudio(xml: string): boolean {
  return parseProfiles(xml).some((p) => (p.audioEncoding ?? "").toUpperCase() === "AAC" || !!p.audioEncoding);
}

export function parseStreamUri(xml: string): string | null {
  const m = xml.match(/<(?:tt:)?Uri>([^<]+)<\/(?:tt:)?Uri>/i);
  return m?.[1]?.trim() ?? null;
}

export function parseAudioSourceCount(xml: string): number {
  return [...xml.matchAll(/<(?:trt:)?AudioSources\b/gi)].length;
}

export function parseVideoSourceCount(xml: string): number {
  return [...xml.matchAll(/<(?:trt:)?VideoSources\b/gi)].length;
}

/** ONVIF often omits :554 or returns 127.0.0.1. */
export function canonicalizeOnvifRtsp(uri: string, cameraHost: string, rtspPort = 554): string | null {
  const raw = uri.trim();
  if (!/^rtsps?:/i.test(raw)) return null;
  try {
    const u = new URL(raw.replace(/^rtsps?:/i, "http:"));
    const loopback = !u.hostname || u.hostname === "0.0.0.0" || u.hostname === "127.0.0.1";
    const host = loopback ? cameraHost : u.hostname;
    const port = u.port ? Number(u.port) : rtspPort;
    return `rtsp://${host}:${port}${u.pathname || "/"}${u.search}`;
  } catch {
    return null;
  }
}

export type OnvifDiscovery = {
  onvifPort: number;
  advertisedAudio: boolean;
  videoSources: number;
  audioSources: number;
  profiles: OnvifProfile[];
};

export async function discoverOnvif(
  host: string,
  opts?: { rtspPort?: number; onvifPort?: number },
): Promise<OnvifDiscovery | null> {
  const rtspPort = opts?.rtspPort ?? 554;
  const ports = opts?.onvifPort ? [opts.onvifPort] : ONVIF_PORTS;

  for (const port of ports) {
    const device = `http://${host}:${port}/onvif/device_service`;
    const caps = await soap(
      device,
      "http://www.onvif.org/ver10/device/wsdl/GetCapabilities",
      `<GetCapabilities xmlns="http://www.onvif.org/ver10/device/wsdl"><Category>All</Category></GetCapabilities>`,
    );
    const media =
      (caps && parseMediaXAddr(caps)) || `http://${host}:${port}/onvif/media_service`;
    const profilesXml = await soap(
      media,
      "http://www.onvif.org/ver10/media/wsdl/GetProfiles",
      `<GetProfiles xmlns="http://www.onvif.org/ver10/media/wsdl"/>`,
    );
    if (!profilesXml) continue;

    const parsed = parseProfiles(profilesXml);
    const profiles: OnvifProfile[] = [];
    for (const p of parsed) {
      const uriXml = await soap(
        media,
        "http://www.onvif.org/ver10/media/wsdl/GetStreamUri",
        `<GetStreamUri xmlns="http://www.onvif.org/ver10/media/wsdl"><StreamSetup><Stream xmlns="http://www.onvif.org/ver10/schema">RTP-Unicast</Stream><Transport xmlns="http://www.onvif.org/ver10/schema"><Protocol>RTSP</Protocol></Transport></StreamSetup><ProfileToken>${p.token}</ProfileToken></GetStreamUri>`,
      );
      const uri = uriXml && parseStreamUri(uriXml);
      const canon = uri && canonicalizeOnvifRtsp(uri, host, rtspPort);
      if (!canon) continue;
      const path = new URL(canon.replace(/^rtsp:/i, "http:")).pathname;
      profiles.push({ ...p, path });
    }
    if (!profiles.length) continue;

    const sourcesXml = await soap(
      media,
      "http://www.onvif.org/ver10/media/wsdl/GetVideoSources",
      `<GetVideoSources xmlns="http://www.onvif.org/ver10/media/wsdl"/>`,
    );
    const audioXml = await soap(
      media,
      "http://www.onvif.org/ver10/media/wsdl/GetAudioSources",
      `<GetAudioSources xmlns="http://www.onvif.org/ver10/media/wsdl"/>`,
    );

    return {
      onvifPort: port,
      advertisedAudio: parsed.some((p) => !!p.audioEncoding),
      videoSources: sourcesXml ? parseVideoSourceCount(sourcesXml) : 0,
      audioSources: audioXml ? parseAudioSourceCount(audioXml) : 0,
      profiles,
    };
  }

  return null;
}

export async function discoverOnvifRtsp(
  host: string,
  rtspPort = 554,
): Promise<{ paths: string[]; advertisedAudio: boolean }> {
  const d = await discoverOnvif(host, { rtspPort });
  if (!d) return { paths: [], advertisedAudio: false };
  return {
    paths: [...new Set(d.profiles.map((p) => p.path))],
    advertisedAudio: d.advertisedAudio,
  };
}
