"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { List, X } from "@phosphor-icons/react";
import { authClient } from "@/lib/auth-client";
import type { SessionUser } from "@/lib/session";
import { cn } from "@/lib/utils";

const links = [
  { href: "/live", label: "Live" },
  { href: "/cameras", label: "Cameras" },
  { href: "/storage", label: "Storage" },
  { href: "/health", label: "Health" },
  { href: "/help/v380", label: "V380 setup" },
];

export function Shell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const live = pathname === "/live";

  async function signOut() {
    await authClient.signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden">
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 md:h-16 md:gap-6 md:px-6">
          <Link href="/live" className="shrink-0 font-medium tracking-tight">
            NVR
          </Link>
          <nav className="hidden min-w-0 items-center gap-4 text-sm text-zinc-400 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn("hover:text-zinc-100", pathname === l.href && "text-zinc-100")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/live"
            data-nvr-mobile
            className={cn(
              "text-sm text-zinc-400 hover:text-zinc-100 md:hidden",
              live && "text-zinc-100",
            )}
          >
            Live
          </Link>
          <div className="ml-auto hidden items-center gap-3 text-sm text-zinc-400 md:flex">
            <span className="max-w-[28ch] truncate">{user.email}</span>
            <span className="num text-zinc-500">{user.role}</span>
            <button className="hover:text-zinc-100" type="button" onClick={signOut}>
              Sign out
            </button>
          </div>
          <button
            type="button"
            data-nvr-mobile
            className="ml-auto inline-flex size-9 items-center justify-center rounded-[8px] text-zinc-200 hover:bg-zinc-800 md:hidden"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <List className="size-5" />}
          </button>
        </div>
        {open ? (
          <div data-nvr-mobile className="flex flex-col gap-1 border-t border-zinc-800 px-4 py-3 md:hidden">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-[8px] px-2 py-2 text-sm text-zinc-300 hover:bg-zinc-900",
                  pathname === l.href && "text-zinc-100",
                )}
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
            <p className="mt-2 truncate px-2 text-sm text-zinc-500">{user.email}</p>
            <button
              type="button"
              className="rounded-[8px] px-2 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-900"
              onClick={signOut}
            >
              Sign out
            </button>
          </div>
        ) : null}
      </header>
      <main
        className={
          live
            ? "max-w-none px-0 py-0 sm:px-1"
            : "mx-auto max-w-[1400px] px-4 py-6 md:px-6 md:py-8"
        }
      >
        {children}
      </main>
    </div>
  );
}
