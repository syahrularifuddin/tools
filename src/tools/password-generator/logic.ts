// Password generation with exact entropy for the "at least one of each chosen set" rule.
import { randBelow } from '../../lib/random';
import { fromLog10 } from '../random-string/logic';

export type Rng = { randBelow: (n: number) => number };

export const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~',
} as const;
export type SetName = keyof typeof SETS;
/** Characters that are easy to mix up when read or typed. */
export const AMBIGUOUS = 'Il1O0o|';

export interface PwOpts { length: number; upper: boolean; lower: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean }

export const MAX_LENGTH = 256;

/** The chosen character sets, each as a list of characters. */
export function pools(o: PwOpts): string[][] {
  return (Object.keys(SETS) as SetName[]).filter((k) => o[k])
    .map((k) => [...SETS[k]].filter((c) => !(o.noAmbiguous && AMBIGUOUS.includes(c))));
}

export function validate(o: PwOpts): string | null {
  const p = pools(o);
  if (!p.length) return 'Choose at least one kind of character.';
  if (!Number.isInteger(o.length) || o.length < 4 || o.length > MAX_LENGTH) return `Length must be a whole number from 4 to ${MAX_LENGTH}.`;
  if (o.length < p.length) return `Length must be at least ${p.length} to include every chosen kind.`;
  return null;
}

/** Uniform over all passwords that contain at least one character of every chosen set. */
export function generatePassword(o: PwOpts, rng: Rng = { randBelow }): string {
  const p = pools(o);
  const all = p.flat();
  for (;;) {
    let pw = '';
    for (let i = 0; i < o.length; i++) pw += all[rng.randBelow(all.length)];
    if (p.every((set) => set.some((c) => pw.includes(c)))) return pw; // rejection keeps it uniform
  }
}

/** Strings of length L over the union of disjoint sets that use every set at least once (inclusion–exclusion). */
export function countPasswords(sizes: number[], L: number): bigint {
  let total = 0n;
  const k = sizes.length;
  for (let mask = 0; mask < 1 << k; mask++) {
    let left = 0, bits = 0;
    for (let i = 0; i < k; i++) if (mask & (1 << i)) bits++; else left += sizes[i];
    const term = BigInt(left) ** BigInt(L);
    total += bits % 2 === 0 ? term : -term; // mask = sets left out; sign (−1)^(how many)
  }
  return total;
}

export function log2Big(n: bigint): number {
  if (n <= 0n) return -Infinity;
  const len = n.toString(2).length;
  const shift = Math.max(0, len - 53);
  return Math.log2(Number(n >> BigInt(shift))) + shift;
}

export function entropyBits(o: PwOpts): number {
  return log2Big(countPasswords(pools(o).map((p) => p.length), o.length));
}

export const STRENGTHS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'] as const;
/** 0..4 by entropy: < 40, < 60, < 80, < 100, ≥ 100 bits. */
export function strength(bits: number): number {
  return bits < 40 ? 0 : bits < 60 ? 1 : bits < 80 ? 2 : bits < 100 ? 3 : 4;
}

/** log10 of the average seconds to guess: half the space at `rate` guesses per second. */
export function log10CrackSeconds(bits: number, rate = 1e10): number {
  return (bits - 1) * Math.log10(2) - Math.log10(rate);
}

const UNITS: [number, string][] = [[1, 'second'], [60, 'minute'], [3600, 'hour'], [86400, 'day'], [31_557_600, 'year']];
/** "less than a second", "3 hours", "12 years", "4.5 × 10¹² years". */
export function durationFromLog10(l: number, fmtN: (n: number) => string = String): string {
  if (!Number.isFinite(l) || l < 0) return 'less than a second';
  const secs = 10 ** l;
  let [div, name] = UNITS[0];
  for (const u of UNITS) if (secs >= u[0]) [div, name] = u;
  const yearsLog = l - Math.log10(31_557_600);
  if (name === 'year' && yearsLog >= 6) return `${fromLog10(yearsLog, fmtN)} years`;
  const n = Math.round(secs / div);
  return `${fmtN(n)} ${name}${n === 1 ? '' : 's'}`;
}
