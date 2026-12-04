// Pixel comparison of two rendered pages. Inputs are RGBA arrays of the same size (canvas ImageData).

/** A pixel counts as changed when any colour channel differs by more than this (0–255). Absorbs anti-aliasing noise. */
export const THRESHOLD = 48;

export interface DiffStats { changed: number; total: number; fraction: number }

export function diffStats(a: Uint8ClampedArray, b: Uint8ClampedArray, threshold = THRESHOLD): DiffStats {
  if (a.length !== b.length) throw new Error('Images must be the same size.');
  const total = a.length / 4;
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.abs(a[i] - b[i]) > threshold || Math.abs(a[i + 1] - b[i + 1]) > threshold || Math.abs(a[i + 2] - b[i + 2]) > threshold) changed++;
  }
  return { changed, total, fraction: total ? changed / total : 0 };
}

/** Difference picture: changed pixels in red, the rest as a faint grey copy of the first image. */
export function diffImage(a: Uint8ClampedArray, b: Uint8ClampedArray, out: Uint8ClampedArray, threshold = THRESHOLD): void {
  for (let i = 0; i < a.length; i += 4) {
    const hit = Math.abs(a[i] - b[i]) > threshold || Math.abs(a[i + 1] - b[i + 1]) > threshold || Math.abs(a[i + 2] - b[i + 2]) > threshold;
    if (hit) { out[i] = 220; out[i + 1] = 38; out[i + 2] = 38; } else {
      const g = Math.round(200 + (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) * (55 / 255));
      out[i] = out[i + 1] = out[i + 2] = g;
    }
    out[i + 3] = 255;
  }
}

export type PageResult =
  | { page: number; kind: 'both'; fraction: number; sameSize: boolean }
  | { page: number; kind: 'first' | 'second' };

/** Overall difference: the mean over all pages, where a page present in only one file counts as 100 % different. */
export function overall(rows: PageResult[]): { fraction: number; differing: number; total: number } {
  if (!rows.length) return { fraction: 0, differing: 0, total: 0 };
  let sum = 0, differing = 0;
  for (const r of rows) {
    const f = r.kind === 'both' ? r.fraction : 1;
    sum += f;
    if (f > 0 || (r.kind === 'both' && !r.sameSize)) differing++;
  }
  return { fraction: sum / rows.length, differing, total: rows.length };
}

/** Compare scale so a page renders `targetWidth` pixels wide, never above 2 px per point. */
export const compareScale = (pageWidth: number, targetWidth = 600) => (pageWidth > 0 ? Math.min(2, targetWidth / pageWidth) : 1);
