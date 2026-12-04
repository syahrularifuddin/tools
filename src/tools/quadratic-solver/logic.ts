// ax² + bx + c = 0: numerically stable roots, plus exact forms (fractions and surds) when the
// coefficients are exact decimals of moderate size.
import { clean } from '../../lib/num';
import { gcd, lcm } from '../gcd-lcm/logic';
import { numToFrac } from '../fraction-calculator/logic';

export interface Root { re: number; im: number }
export type Solution =
  | { kind: 'quadratic'; disc: number; roots: Root[]; vertex: [number, number]; exact: string[] | null }
  | { kind: 'linear'; root: number }
  | { kind: 'none' } | { kind: 'all' } | { kind: 'error'; error: string };

export function solve(a: number, b: number, c: number): Solution {
  if (![a, b, c].every(Number.isFinite)) return { kind: 'error', error: 'Enter a number for a, b and c.' };
  if (a === 0) {
    if (b === 0) return { kind: c === 0 ? 'all' : 'none' };
    return { kind: 'linear', root: clean(-c / b) || 0 };
  }
  const disc = b * b - 4 * a * c;
  if (!Number.isFinite(disc)) return { kind: 'error', error: 'The coefficients are too large.' };
  let roots: Root[];
  if (disc > 0) {
    // Avoid cancellation: q = −(b + sign(b)·√D)/2, x₁ = q/a, x₂ = c/q.
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(disc)) / 2;
    roots = [q / a, c / q].sort((x, y) => y - x).map((re) => ({ re: clean(re) || 0, im: 0 }));
  } else if (disc === 0) {
    roots = [{ re: clean(-b / (2 * a)) || 0, im: 0 }];
  } else {
    const re = clean(-b / (2 * a)) || 0, im = clean(Math.sqrt(-disc) / (2 * Math.abs(a)));
    roots = [{ re, im }, { re, im: -im }];
  }
  const h = -b / (2 * a);
  return { kind: 'quadratic', disc: clean(disc), roots, vertex: [clean(h) || 0, clean(c - (b * b) / (4 * a)) || 0], exact: exactRoots(a, b, c) };
}

const MAX_EXACT = 1e6;

/** k, m with n = k²·m and m square-free. */
export function squareFree(n: number): [number, number] {
  let k = 1, m = n;
  for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { k *= f; m /= f * f; }
  return [k, m];
}

const big = (x: bigint) => (x < 0n ? -x : x);
const minus = (s: string) => s.replace(/^-/, '−');

/** Exact roots like "3/2", "(−3 ± √5)/2" or "−1 ± 2i"; null when the coefficients are too big to factor. */
export function exactRoots(a: number, b: number, c: number): string[] | null {
  const fs = [a, b, c].map((x) => numToFrac(x));
  const den = fs.reduce((l, f) => lcm(l, f.d), 1n);
  let [A, B, C] = fs.map((f) => f.n * (den / f.d));
  const g0 = gcd(gcd(A, B), C);
  [A, B, C] = [A / g0, B / g0, C / g0];
  if ([A, B, C].some((x) => big(x) > BigInt(MAX_EXACT))) return null;
  if (A < 0n) [A, B, C] = [-A, -B, -C];
  const D = Number(B * B - 4n * A * C);
  const twoA = 2n * A;
  const frac = (n: bigint, d: bigint) => {
    const g = gcd(n, d) || 1n;
    const [p, q] = [n / g, d / g];
    return minus(q === 1n ? String(p) : `${p}/${q}`);
  };
  if (D >= 0) {
    const s = Math.round(Math.sqrt(D));
    if (s * s === D) {
      const S = BigInt(s);
      const rs = [frac(-B + S, twoA), frac(-B - S, twoA)];
      return rs[0] === rs[1] ? [rs[0]] : rs;
    }
  }
  const [k0, m] = squareFree(Math.abs(D));
  const k = BigInt(k0);
  const g = gcd(gcd(B, k), twoA) || 1n;
  const p = -B / g, kk = k / g, q = twoA / g;
  const surd = `${kk === 1n ? '' : kk}${m === 1 ? '' : `√${m}`}${D < 0 ? 'i' : ''}` || '1';
  const body = p === 0n ? `±${surd}` : `${minus(String(p))} ± ${surd}`;
  return [q === 1n ? body : p === 0n ? `${body}/${q}` : `(${body})/${q}`];
}
