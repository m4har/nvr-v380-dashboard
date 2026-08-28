export type Span = { start: number; end: number };

export function mergeSpans(spans: Span[]): Span[] {
  if (spans.length === 0) return [];
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const out: Span[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const last = out[out.length - 1];
    if (cur.start <= last.end) last.end = Math.max(last.end, cur.end);
    else out.push({ ...cur });
  }
  return out;
}

export function findGaps(spans: Span[], windowStart: number, windowEnd: number): Span[] {
  const merged = mergeSpans(
    spans
      .map((s) => ({
        start: Math.max(s.start, windowStart),
        end: Math.min(s.end, windowEnd),
      }))
      .filter((s) => s.end > s.start),
  );
  const gaps: Span[] = [];
  let cursor = windowStart;
  for (const s of merged) {
    if (s.start > cursor) gaps.push({ start: cursor, end: s.start });
    cursor = Math.max(cursor, s.end);
  }
  if (cursor < windowEnd) gaps.push({ start: cursor, end: windowEnd });
  return gaps;
}
