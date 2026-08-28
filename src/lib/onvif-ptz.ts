import {
  clampPtzAxis,
  parseMediaXAddr,
  parseProfiles,
  parsePtzXAddr,
  soap,
} from "./onvif";

const ONVIF_PORTS = [8899, 8080];

function soapFault(xml: string | null): string | null {
  if (!xml) return "no response";
  if (!/<s:Fault[\s>]/i.test(xml) && !/SOAP-ENV:Fault/i.test(xml)) return null;
  const reason = xml.match(/<(?:s:)?(?:Text|faultstring)[^>]*>([^<]+)</i);
  return reason?.[1]?.trim() || "ONVIF fault";
}

export type PtzPreset = { token: string; name: string };

export type PtzSession = {
  ptzUrl: string;
  profileToken: string;
  home: boolean;
  presets: PtzPreset[];
};

export function parsePresets(xml: string): PtzPreset[] {
  const out: PtzPreset[] = [];
  for (const m of xml.matchAll(/<(?:tptz:)?Preset\b([^>]*)>([\s\S]*?)<\/(?:tptz:)?Preset>/gi)) {
    const token = m[1].match(/\btoken="([^"]+)"/i)?.[1];
    if (!token) continue;
    const name = m[2].match(/<(?:tt:)?Name>([^<]+)<\/(?:tt:)?Name>/i)?.[1]?.trim() ?? token;
    out.push({ token, name });
  }
  return out;
}

export async function openPtzSession(
  host: string,
  opts?: { onvifPort?: number },
): Promise<PtzSession | null> {
  const ports = opts?.onvifPort ? [opts.onvifPort] : ONVIF_PORTS;

  for (const port of ports) {
    const device = `http://${host}:${port}/onvif/device_service`;
    const caps = await soap(
      device,
      "http://www.onvif.org/ver10/device/wsdl/GetCapabilities",
      `<GetCapabilities xmlns="http://www.onvif.org/ver10/device/wsdl"><Category>All</Category></GetCapabilities>`,
    );
    const ptzUrl = caps && parsePtzXAddr(caps);
    if (!ptzUrl) continue;
    const media = (caps && parseMediaXAddr(caps)) || `http://${host}:${port}/onvif/media_service`;
    const profilesXml = await soap(
      media,
      "http://www.onvif.org/ver10/media/wsdl/GetProfiles",
      `<GetProfiles xmlns="http://www.onvif.org/ver10/media/wsdl"/>`,
    );
    if (!profilesXml) continue;
    const parsed = parseProfiles(profilesXml);
    const profileToken = (parsed.find((p) => p.hasPtz) ?? parsed[0])?.token;
    if (!profileToken) continue;

    const nodesXml = await soap(
      ptzUrl,
      "http://www.onvif.org/ver20/ptz/wsdl/GetNodes",
      `<GetNodes xmlns="http://www.onvif.org/ver20/ptz/wsdl"/>`,
    );
    const home = !!nodesXml && /HomeSupported>\s*true\s*</i.test(nodesXml);
    const presetsXml = await soap(
      ptzUrl,
      "http://www.onvif.org/ver20/ptz/wsdl/GetPresets",
      `<GetPresets xmlns="http://www.onvif.org/ver20/ptz/wsdl"><ProfileToken>${profileToken}</ProfileToken></GetPresets>`,
    );
    const presets = presetsXml && !soapFault(presetsXml) ? parsePresets(presetsXml) : [];
    return { ptzUrl, profileToken, home, presets };
  }
  return null;
}

async function ptzCall(session: PtzSession, action: string, inner: string): Promise<void> {
  const xml = await soap(session.ptzUrl, action, inner);
  const fault = soapFault(xml);
  if (fault) throw new Error(fault);
}

export async function ptzContinuousMove(
  session: PtzSession,
  pan: number,
  tilt: number,
  zoom: number,
): Promise<void> {
  const x = clampPtzAxis(pan);
  const y = clampPtzAxis(tilt);
  const z = clampPtzAxis(zoom);
  await ptzCall(
    session,
    "http://www.onvif.org/ver20/ptz/wsdl/ContinuousMove",
    `<ContinuousMove xmlns="http://www.onvif.org/ver20/ptz/wsdl"><ProfileToken>${session.profileToken}</ProfileToken><Velocity xmlns:tt="http://www.onvif.org/ver10/schema"><tt:PanTilt x="${x}" y="${y}"/><tt:Zoom x="${z}"/></Velocity></ContinuousMove>`,
  );
}

export async function ptzStop(session: PtzSession): Promise<void> {
  await ptzCall(
    session,
    "http://www.onvif.org/ver20/ptz/wsdl/Stop",
    `<Stop xmlns="http://www.onvif.org/ver20/ptz/wsdl"><ProfileToken>${session.profileToken}</ProfileToken><PanTilt>true</PanTilt><Zoom>true</Zoom></Stop>`,
  );
}

export async function ptzHome(session: PtzSession): Promise<void> {
  await ptzCall(
    session,
    "http://www.onvif.org/ver20/ptz/wsdl/GotoHomePosition",
    `<GotoHomePosition xmlns="http://www.onvif.org/ver20/ptz/wsdl"><ProfileToken>${session.profileToken}</ProfileToken></GotoHomePosition>`,
  );
}

export async function ptzGotoPreset(session: PtzSession, token: string): Promise<void> {
  const t = token.replace(/[<>&'"]/g, "");
  if (!t) throw new Error("preset required");
  await ptzCall(
    session,
    "http://www.onvif.org/ver20/ptz/wsdl/GotoPreset",
    `<GotoPreset xmlns="http://www.onvif.org/ver20/ptz/wsdl"><ProfileToken>${session.profileToken}</ProfileToken><PresetToken>${t}</PresetToken></GotoPreset>`,
  );
}

export { clampPtzAxis };
