import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";
import { probeRtsp } from "@/lib/probe";

export async function POST(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = (await req.json()) as {
    host: string;
    port?: number;
    username: string;
    password: string;
    path?: string;
    onvifPort?: number;
  };
  if (!body.host) return NextResponse.json({ error: "host required" }, { status: 400 });
  const result = await probeRtsp({
    host: body.host,
    port: body.port ?? 554,
    username: body.username ?? "admin",
    password: body.password ?? "",
    path: body.path,
    onvifPort: body.onvifPort,
  });
  return NextResponse.json(result);
}
