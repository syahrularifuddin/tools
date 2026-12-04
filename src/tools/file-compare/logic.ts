// Byte-for-byte comparison, chunk by chunk. Pure: the UI feeds equal-offset chunks of both files.

export interface Diff { first: number; count: number }

/** First differing index (-1 if none) and number of differing bytes over the common length. */
export function diffBytes(a: Uint8Array, b: Uint8Array): Diff {
  const n = Math.min(a.length, b.length);
  let first = -1, count = 0;
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) { if (first < 0) first = i; count++; }
  return { first, count };
}

export interface Compared { identical: boolean; first: number | null; differing: number; extra: number }

/**
 * Combine per-chunk diffs (in order, with their offsets) into a verdict. When one file is a prefix of
 * the other, the first difference is where the shorter one ends; `extra` counts the bytes past it.
 */
export function combine(chunks: { offset: number; diff: Diff }[], sizeA: number, sizeB: number): Compared {
  let first: number | null = null, differing = 0;
  for (const { offset, diff } of chunks) {
    if (diff.first >= 0 && first === null) first = offset + diff.first;
    differing += diff.count;
  }
  const extra = Math.abs(sizeA - sizeB);
  if (first === null && extra) first = Math.min(sizeA, sizeB);
  return { identical: first === null, first, differing, extra };
}

/** 16-byte-aligned window [start, end) around `offset`: the row before, its row and the row after. */
export function contextWindow(offset: number, maxSize: number): [number, number] {
  const start = Math.max(0, Math.floor(offset / 16) * 16 - 16);
  return [start, Math.min(maxSize, start + 48)];
}
