import { NextResponse } from "next/server";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/lib/db";
import { account, user } from "@/lib/schema";
import { requireAdmin } from "@/lib/session";

export async function POST(req: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = (await req.json()) as { email: string; password: string; name?: string; role?: string };
  if (!body.email || !body.password) {
    return NextResponse.json({ error: "email and password required" }, { status: 400 });
  }
  const now = new Date();
  const id = crypto.randomUUID();
  const role = body.role === "admin" ? "admin" : "viewer";
  db.insert(user)
    .values({
      id,
      name: body.name || body.email,
      email: body.email,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      role,
    })
    .run();
  db.insert(account)
    .values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(body.password),
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return NextResponse.json({ id, role });
}
