// Logarithms in any base, and the antilog b^y.
import { clean } from '../../lib/num';

export type Result = { value: number } | { error: string };

/** Base text: a number, or "e" for the natural log. */
export function parseBase(s: string, parse: (t: string) => number): number {
  return /^\s*e\s*$/i.test(s) ? Math.E : parse(s);
}

export function validateBase(b: number): string | null {
  if (!Number.isFinite(b)) return 'Enter a base (a number, or e).';
  if (b <= 0) return 'The base must be greater than 0.';
  if (b === 1) return 'The base cannot be 1.';
  return null;
}

export function log(x: number, b: number): Result {
  const be = validateBase(b);
  if (be) return { error: be };
  if (!Number.isFinite(x)) return { error: 'Enter a number.' };
  if (x <= 0) return { error: 'The logarithm is only defined for numbers greater than 0.' };
  const v = b === 10 ? Math.log10(x) : b === 2 ? Math.log2(x) : b === Math.E ? Math.log(x) : Math.log(x) / Math.log(b);
  const k = Math.round(v);
  // Exact powers come out exact: log₃(243) = 5, not 4.999999999999999.
  return { value: Math.abs(v - k) < 1e-9 && b ** k === x ? k : clean(v) };
}

export function antilog(y: number, b: number): Result {
  const be = validateBase(b);
  if (be) return { error: be };
  if (!Number.isFinite(y)) return { error: 'Enter a number.' };
  const v = b ** y;
  return Number.isFinite(v) ? { value: clean(v) } : { error: 'The result is too large to show.' };
}
