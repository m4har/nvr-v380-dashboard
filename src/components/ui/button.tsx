"use client";

import { CircleNotch } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

export function Button({
  className,
  variant = "primary",
  pending,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger" | "outline";
  pending?: boolean;
}) {
  const styles = {
    primary: "bg-emerald-400 text-emerald-950 hover:bg-emerald-300",
    ghost: "bg-transparent text-zinc-200 hover:bg-zinc-800",
    danger: "bg-red-400 text-zinc-950 hover:bg-red-300",
    outline: "border border-zinc-600 bg-transparent text-zinc-100 hover:bg-zinc-800",
  }[variant];
  return (
    <button
      disabled={disabled || pending}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-[8px] px-3 text-sm font-medium whitespace-nowrap transition active:scale-[0.98] disabled:opacity-50",
        styles,
        className,
      )}
      {...props}
    >
      {pending ? <CircleNotch className="size-4 shrink-0 animate-spin" weight="bold" /> : null}
      {children}
    </button>
  );
}
