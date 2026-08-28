import { cn } from "@/lib/utils";
import type { InputHTMLAttributes } from "react";

export function Input({ className, autoComplete = "off", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      autoComplete={autoComplete}
      className={cn(
        "h-9 w-full rounded-[8px] border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-100 placeholder:text-zinc-500",
        className,
      )}
      {...props}
    />
  );
}
