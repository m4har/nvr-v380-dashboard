import { boot } from "@/lib/boot";
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

export async function GET(req: Request) {
  await boot();
  return handlers.GET(req);
}

export async function POST(req: Request) {
  await boot();
  return handlers.POST(req);
}
