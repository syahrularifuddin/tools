// Compression helpers. The encoder is injected, so the search is pure and testable.

export interface Probe<T> { size: number; value: T }
export interface SearchResult<T> { quality: number; probe: Probe<T>; reached: boolean }

/**
 * Highest quality whose output is at most `target` bytes, by bisection (sizes grow with quality).
 * At most `steps + 2` encodes. If even the lowest quality is too big, returns it with reached = false.
 */
export async function searchQuality<T>(
  encode: (q: number) => Promise<Probe<T>>, target: number, lo = 0.05, hi = 0.95, steps = 6,
): Promise<SearchResult<T>> {
  const top = await encode(hi);
  if (top.size <= target) return { quality: hi, probe: top, reached: true };
  const bottom = await encode(lo);
  if (bottom.size > target) return { quality: lo, probe: bottom, reached: false };
  let best: SearchResult<T> = { quality: lo, probe: bottom, reached: true };
  let a = lo, b = hi;
  for (let i = 0; i < steps; i++) {
    const q = Math.round(((a + b) / 2) * 100) / 100;
    if (q <= a || q >= b) break;
    const p = await encode(q);
    if (p.size <= target) { best = { quality: q, probe: p, reached: true }; a = q; } else b = q;
  }
  return best;
}

/** Target size in bytes from a kB value (decimal kB, like file managers). */
export function targetBytes(kb: number): number | null {
  return Number.isFinite(kb) && kb > 0 && kb <= 1_000_000 ? Math.round(kb * 1000) : null;
}
