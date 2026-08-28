import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { listMtxPaths } from "@/lib/mediamtx";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const paths = await listMtxPaths();
  return NextResponse.json({ paths });
}
