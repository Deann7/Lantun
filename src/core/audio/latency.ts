const MAX_PAIR_OFFSET_MS = 600;
const MIN_PAIRS = 3;
export const MIN_LATENCY_MS = -300;
export const MAX_LATENCY_MS = 600;

export function clampLatencyMs(value: number): number {
  return Math.max(MIN_LATENCY_MS, Math.min(MAX_LATENCY_MS, value));
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] ?? 0;
  if (sorted.length % 2 === 1) return upper;
  return ((sorted[mid - 1] ?? upper) + upper) / 2;
}

/** Median signed offset (tap - click) over taps paired to their nearest click. */
export function estimateLatencyMs(
  clickTimesMs: number[],
  tapTimesMs: number[],
): number | null {
  if (clickTimesMs.length === 0) return null;

  const offsets: number[] = [];
  for (const tap of tapTimesMs) {
    let nearest = clickTimesMs[0] ?? 0;
    for (const click of clickTimesMs) {
      if (Math.abs(tap - click) < Math.abs(tap - nearest)) nearest = click;
    }
    const offset = tap - nearest;
    if (Math.abs(offset) <= MAX_PAIR_OFFSET_MS) offsets.push(offset);
  }

  if (offsets.length < MIN_PAIRS) return null;
  return Math.round(median(offsets));
}
