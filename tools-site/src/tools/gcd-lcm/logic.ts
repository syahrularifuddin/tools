// BigInt GCD / LCM. Also the integer helpers other math tools import (fraction, ratio).

export const babs = (a: bigint): bigint => (a < 0n ? -a : a);

export function gcd(a: bigint, b: bigint): bigint {
  a = babs(a); b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** LCM, with lcm(0, x) = 0. Always non-negative. */
export function lcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return babs((a / gcd(a, b)) * b);
}

export interface Step { a: bigint; b: bigint; q: bigint; r: bigint }

/** Euclid's algorithm on |a|, |b|: each row is a = q·b + r. */
export function euclidSteps(a: bigint, b: bigint): Step[] {
  a = babs(a); b = babs(b);
  if (a < b) [a, b] = [b, a];
  const steps: Step[] = [];
  while (b) {
    const q = a / b, r = a % b;
    steps.push({ a, b, q, r });
    [a, b] = [b, r];
  }
  return steps;
}

export const MAX_COUNT = 100;
export const MAX_DIGITS = 200;

/** Whole numbers separated by spaces, commas, semicolons or new lines. */
export function parseInts(text: string): { values: bigint[]; bad: string[] } {
  const values: bigint[] = [], bad: string[] = [];
  for (const t of text.split(/[\s,;]+/).filter(Boolean)) {
    const u = t.replace(/[−–]/g, '-');
    if (new RegExp(`^[+-]?\\d{1,${MAX_DIGITS}}$`).test(u)) values.push(BigInt(u));
    else bad.push(t);
  }
  return { values, bad };
}

export function validate(p: { values: bigint[]; bad: string[] }): string | null {
  if (p.bad.length) return `Not a whole number: ${p.bad.slice(0, 3).join(', ')}${p.bad.length > 3 ? '…' : ''}`;
  if (p.values.length < 2) return 'Enter at least two whole numbers.';
  if (p.values.length > MAX_COUNT) return `Enter at most ${MAX_COUNT} numbers.`;
  return null;
}

export function gcdLcm(values: bigint[]): { gcd: bigint; lcm: bigint } {
  return { gcd: values.reduce(gcd), lcm: values.reduce(lcm) };
}
