// Powers and roots over the reals. Whole-number powers too big for a double are exact with BigInt.
import { clean } from '../../lib/num';

export type Result = { value: number; exact?: bigint } | { error: string };

/** An exponent typed as a number or a fraction "p/q" (so (−8)^(1/3) can be exact). */
export interface Exp { v: number; p?: number; q?: number }

export function parseExp(s: string, parse: (t: string) => number): Exp | null {
  const m = /^\s*([+−-]?\d+)\s*\/\s*(\d+)\s*$/.exec(s);
  if (m) {
    let p = Number(m[1].replace('−', '-')), q = Number(m[2]);
    if (q === 0) return null;
    for (let a = Math.abs(p), b = q; ; [a, b] = [b, a % b]) if (!b) { p /= a || 1; q /= a || 1; break; }
    return { v: p / q, p, q };
  }
  const v = parse(s);
  return Number.isFinite(v) ? { v } : null;
}

const MAX_EXACT_DIGITS = 20_000;

/** If e is (close to) p/q with odd q ≤ 99, return p; for real powers of negative bases. */
function oddDenominator(e: Exp): number | null {
  if (e.p !== undefined && e.q !== undefined) return e.q % 2 ? e.p : null;
  for (let d = 3; d <= 99; d += 2) {
    const n = Math.round(e.v * d);
    if (Math.abs(e.v * d - n) < 1e-9) return n;
  }
  return null;
}

export function power(x: number, e: Exp): Result {
  const y = e.v;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { error: 'Enter a base and an exponent.' };
  if (x === 0 && y < 0) return { error: 'Zero to a negative power is undefined (division by zero).' };
  if (x < 0 && !Number.isInteger(y)) {
    const p = oddDenominator(e);
    if (p === null) return { error: 'A negative base to this fractional power has no real value.' };
    return finish((p % 2 ? -1 : 1) * Math.pow(-x, y));
  }
  const value = Math.pow(x, y);
  if (Number.isInteger(x) && Number.isInteger(y) && y > 0 && Math.abs(value) > Number.MAX_SAFE_INTEGER
    && y * Math.log10(Math.abs(x)) < MAX_EXACT_DIGITS) {
    return { value, exact: BigInt(x) ** BigInt(y) };
  }
  return finish(value);
}

/** Real n-th root. Odd roots of negatives are negative; even roots of negatives have no real value. */
export function root(x: number, n: number): Result {
  if (!Number.isFinite(x) || !Number.isFinite(n)) return { error: 'Enter a number and a root degree.' };
  if (n === 0) return { error: 'The 0th root is undefined.' };
  if (!Number.isInteger(n)) {
    if (x < 0) return { error: 'A negative number has no real root of a non-integer degree.' };
    return finish(Math.pow(x, 1 / n));
  }
  if (x < 0 && n % 2 === 0) return { error: `A negative number has no real ${n === 2 ? 'square' : 'even'} root.` };
  if (n < 0) {
    const r = root(x, -n);
    if ('error' in r) return r;
    return r.value === 0 ? { error: 'Division by zero.' } : finish(1 / r.value);
  }
  const a = Math.abs(x);
  let r = n === 1 ? a : n === 2 ? Math.sqrt(a) : n === 3 ? Math.cbrt(a) : Math.pow(a, 1 / n);
  const k = Math.round(r);
  if (k ** n === a) r = k; // exact integer root: 1024^(1/10) = 2
  return finish(x < 0 ? -r : r);
}

function finish(v: number): Result {
  if (Number.isNaN(v)) return { error: 'No real result.' };
  if (!Number.isFinite(v)) return { error: 'The result is too large to show.' };
  return { value: clean(v) };
}
