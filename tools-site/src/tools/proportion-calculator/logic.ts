// Solve a/b = c/d for the one value left empty (NaN), by cross-multiplication: a·d = b·c.
import { clean } from '../../lib/num';

export type Key = 'a' | 'b' | 'c' | 'd';
export type Vals = Record<Key, number>;
export type Result =
  | { kind: 'solved'; key: Key; value: number }
  | { kind: 'check'; holds: boolean }
  | { kind: 'error'; error: string };

const keys: Key[] = ['a', 'b', 'c', 'd'];

export function solve(v: Vals): Result {
  const missing = keys.filter((k) => !Number.isFinite(v[k]));
  if (missing.length > 1) return { kind: 'error', error: 'Fill in three values and leave one empty.' };
  if (v.b === 0 || v.d === 0) return { kind: 'error', error: 'A denominator (B or D) cannot be zero.' };
  if (!missing.length) {
    // a/b = c/d ⇔ (a/c)·(d/b) = 1. Two reciprocal ratios: no overflow or underflow when it holds.
    const holds = v.a === 0 || v.c === 0 ? v.a === 0 && v.c === 0 : Math.abs((v.a / v.c) * (v.d / v.b) - 1) <= 1e-12;
    return { kind: 'check', holds };
  }
  const key = missing[0];
  // a = b·c/d, b = a·d/c, c = a·d/b, d = b·c/a; [x, y, den] means x·(y/den), dividing first to avoid overflow.
  const [x, y, den] = { a: [v.b, v.c, v.d], b: [v.a, v.d, v.c], c: [v.a, v.d, v.b], d: [v.b, v.c, v.a] }[key];
  const zeroNum = x === 0 || y === 0;
  if (den === 0 && zeroNum) return { kind: 'error', error: `Both sides are zero, so any non-zero ${key.toUpperCase()} makes the proportion true.` };
  if (den === 0) return { kind: 'error', error: `${key === 'b' ? 'C' : 'A'} is zero, so no value of ${key.toUpperCase()} makes the proportion true.` };
  // x·(y/den) or (x/den)·y: whichever order keeps the middle step in range.
  const bad = (n: number) => !Number.isFinite(n) || (n === 0 && !zeroNum);
  let value = clean(x * (y / den));
  if (bad(value)) value = clean((x / den) * y);
  if (value === 0 && !zeroNum) return { kind: 'error', error: 'The result is too small to show.' };
  if ((key === 'b' || key === 'd') && value === 0) {
    const [zero, other] = key === 'b' ? ['A', 'C'] : ['C', 'A'];
    return { kind: 'error', error: `${zero} is zero but ${other} is not, so no value of ${key.toUpperCase()} makes the proportion true.` };
  }
  return Number.isFinite(value) ? { kind: 'solved', key, value } : { kind: 'error', error: 'The result is too large.' };
}
