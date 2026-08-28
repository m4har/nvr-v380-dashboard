import { redirect } from "next/navigation";
import { boot } from "@/lib/boot";
import { getSessionUser } from "@/lib/session";
import { Shell } from "@/components/shell";

export async function AppShell({ children }: { children: React.ReactNode }) {
  await boot();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <Shell user={user}>{children}</Shell>;
}
