import { AppShell } from "@/components/app-shell";
import { StoragePicker } from "@/components/storage-picker";

export default function StoragePage() {
  return (
    <AppShell>
      <h1 className="mb-2 text-2xl font-medium tracking-tight">Storage</h1>
      <p className="mb-8 max-w-[65ch] text-sm text-zinc-400">
        New recordings go to the active root. Older segments stay on the disk they were written to and remain playable.
      </p>
      <StoragePicker />
    </AppShell>
  );
}
