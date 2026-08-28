import { count } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "./db";
import { account, user } from "./schema";
import { env } from "./env";

export async function seedAdmin() {
  const [{ n }] = db.select({ n: count() }).from(user).all();
  if (n > 0) return;
  const now = new Date();
  const id = crypto.randomUUID();
  db.insert(user)
    .values({
      id,
      name: "Admin",
      email: env.adminEmail,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      role: "admin",
    })
    .run();
  const password = await hashPassword(env.adminPassword);
  db.insert(account)
    .values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password,
      createdAt: now,
      updatedAt: now,
    })
    .run();
}
