import * as random from '../../lib/random';
import { clean } from '../../lib/num';

export type Rng = typeof random;

export interface Input {
  min: number;
  max: number;
  count: number;
  /** Decimal places; 0 = whole numbers. */
  decimals: number;
  /** No repeats. */
  unique: boolean;
}

export const MAX_COUNT = 10000;
export const MAX_DECIMALS = 10;

/** The draw happens on integers lo..hi, in steps of 10^-decimals. */
export function bounds(i: Input) {
  const scale = 10 ** i.decimals;
  const lo = Math.ceil(clean(i.min * scale));
  const hi = Math.floor(clean(i.max * scale));
  return { lo, hi, scale, size: hi - lo + 1 };
}

export function validate(i: Input): string | null {
  if (![i.min, i.max, i.count, i.decimals].every(Number.isFinite)) return 'Enter numbers for min, max and count.';
  if (!Number.isInteger(i.decimals) || i.decimals < 0 || i.decimals > MAX_DECIMALS) return `Decimal places must be a whole number from 1 to ${MAX_DECIMALS}.`;
  if (i.decimals === 0 && !(Number.isInteger(i.min) && Number.isInteger(i.max))) return 'Use whole numbers for min and max, or turn on decimals.';
  if (i.min > i.max) return 'Min must not be greater than max.';
  if (!Number.isInteger(i.count) || i.count < 1 || i.count > MAX_COUNT) return `Count must be a whole number from 1 to ${MAX_COUNT.toLocaleString('en-US')}.`;
  const { lo, hi, size } = bounds(i);
  if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || size > 2 ** 53) return 'That range is too large. Narrow it or use fewer decimal places.';
  if (size < 1) return `No number with ${i.decimals} decimal places lies between min and max.`;
  if (i.unique && i.count > size) return `Only ${size} different values fit in this range. Lower the count or allow repeats.`;
  return null;
}

/** Draw `count` numbers. Call only when validate() returned null. */
export function generate(i: Input, rng: Rng = random): number[] {
  const { lo, hi, scale, size } = bounds(i);
  let ks: number[];
  if (!i.unique) {
    ks = Array.from({ length: i.count }, () => rng.randInt(lo, hi));
  } else {
    // Floyd's algorithm: a uniform k-subset in O(k) draws and memory, whatever the range size.
    const set = new Set<number>();
    for (let j = size - i.count; j < size; j++) {
      const t = rng.randInt(0, j);
      set.add(set.has(t) ? j : t);
    }
    ks = rng.shuffle([...set]).map((k) => lo + k); // Floyd's insertion order is not uniform
  }
  return scale === 1 ? ks : ks.map((k) => k / scale);
}
