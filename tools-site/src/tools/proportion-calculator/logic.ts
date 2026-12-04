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
    const l = v.a * v.d, r = v.b * v.c;
    return { kind: 'check', holds: Math.abs(l - r) <= 1e-12 * Math.max(Math.abs(l), Math.abs(r)) };
  }
  const key = missing[0];
  // Divide by the known partner of the missing value: a = b·c/d, b = a·d/c, c = a·d/b, d = b·c/a.
  const [num, den] = { a: [v.b * v.c, v.d], b: [v.a * v.d, v.c], c: [v.a * v.d, v.b], d: [v.b * v.c, v.a] }[key];
  if (den === 0 && num === 0) return { kind: 'error', error: `Both sides are zero, so any non-zero ${key.toUpperCase()} makes the proportion true.` };
  if (den === 0) return { kind: 'error', error: `${key === 'b' ? 'C' : 'A'} is zero, so no value of ${key.toUpperCase()} makes the proportion true.` };
  const value = clean(num / den);
  if ((key === 'b' || key === 'd') && value === 0) {
    const [zero, other] = key === 'b' ? ['A', 'C'] : ['C', 'A'];
    return { kind: 'error', error: `${zero} is zero but ${other} is not, so no value of ${key.toUpperCase()} makes the proportion true.` };
  }
  return Number.isFinite(value) ? { kind: 'solved', key, value } : { kind: 'error', error: 'The result is too large.' };
}
