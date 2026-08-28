import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  return new NextResponse(null, { status: 404 });
}
