export type DeletionSeg = { id: string; bytes: number; startedAt: number };

export function pickDeletions(
  segments: DeletionSeg[],
  totalBytes: number,
  quotaBytes: number,
): string[] {
  if (quotaBytes <= 0) return [];
  if (totalBytes <= quotaBytes) return [];
  const sorted = [...segments].sort((a, b) => a.startedAt - b.startedAt);
  const ids: string[] = [];
  let remaining = totalBytes;
  for (const s of sorted) {
    if (remaining <= quotaBytes) break;
    ids.push(s.id);
    remaining -= s.bytes;
  }
  return ids;
}

export function estimateHours(bytesLast24h: number, quotaBytes: number): number | null {
  if (bytesLast24h <= 0) return null;
  return (quotaBytes / bytesLast24h) * 24;
}
