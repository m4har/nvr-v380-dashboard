import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "zinc",
}: {
  children: React.ReactNode;
  tone?: "zinc" | "emerald" | "red" | "amber";
}) {
  const map = {
    zinc: "bg-zinc-800 text-zinc-300",
    emerald: "bg-emerald-950 text-emerald-300",
    red: "bg-red-950 text-red-300",
    amber: "bg-amber-950 text-amber-200",
  };
  return (
    <span className={cn("inline-flex rounded-[8px] px-1.5 py-0.5 text-[11px] font-medium", map[tone])}>
      {children}
    </span>
  );
}
