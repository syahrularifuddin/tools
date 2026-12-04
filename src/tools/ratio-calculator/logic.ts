// Ratios. Decimal terms are scaled to whole numbers exactly (via fractions), then divided by their GCD.
import { clean } from '../../lib/num';
import { gcd, lcm } from '../gcd-lcm/logic';
import { numToFrac, frac, type Frac } from '../fraction-calculator/logic';

export function validate(terms: number[]): string | null {
  if (terms.some((t) => !Number.isFinite(t))) return 'Enter a number for each term.';
  if (terms.some((t) => t < 0)) return 'Ratio terms cannot be negative.';
  if (terms.every((t) => t === 0)) return 'At least one term must be above zero.';
  if (terms.some((t) => t !== 0 && (Math.abs(t) > 1e15 || Math.abs(t) < 1e-9))) return 'Use terms between 0.000000001 and 10¹⁵.';
  return null;
}

/** 1.5 : 2.25 -> [2, 3]; 1920 : 1080 -> [16, 9]. */
export function simplify(terms: number[]): bigint[] {
  const fs = terms.map((x) => numToFrac(x));
  const den = fs.reduce((l, f) => lcm(l, f.d), 1n);
  const ints = fs.map((f) => f.n * (den / f.d));
  const g = ints.reduce(gcd);
  return ints.map((x) => x / g);
}

/** a/b as an exact fraction (b > 0). */
export function asFraction(a: number, b: number): Frac {
  const fa = numToFrac(a), fb = numToFrac(b);
  return frac(fa.n * fb.d, fa.d * fb.n);
}

/** Solve a : b = c : x. */
export function scale(a: number, b: number, c: number): number {
  return clean((b * c) / a);
}
