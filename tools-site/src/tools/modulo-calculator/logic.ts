// a mod n under the three common conventions. Whole numbers use BigInt (any size); decimals use doubles.
import { clean, parseNum } from '../../lib/num';
import { decimalSep } from '../statistics-calculator/logic';

export type Operand = bigint | number;
export type Kind = 'truncated' | 'floored' | 'euclidean';
export interface Row { kind: Kind; q: Operand; r: Operand }

/** Whole numbers become BigInt (exact at any size); anything else a double. Null for junk. */
export function parseOperand(s: string, loc: string): Operand | null {
  const v = parseNum(s, loc);
  if (!Number.isFinite(v)) return null;
  if (!Number.isInteger(v)) return v;
  const group = decimalSep(loc) === ',' ? '.' : ',';
  const digits = s.trim().replace(/[\s _']/g, '').replace(/[−–]/g, '-').split(group).join('');
  return /^[+-]?\d{1,1000}$/.test(digits) ? BigInt(digits) : v; // "1e3" stays a number
}

export function mods(a: Operand, n: Operand): Row[] | { error: string } {
  if (typeof a === 'bigint' && typeof n === 'bigint') {
    if (n === 0n) return { error: 'The divisor cannot be zero.' };
    const qt = a / n, rt = a % n;
    const fl = rt !== 0n && (rt < 0n) !== (n < 0n);
    const re = rt < 0n ? rt + (n < 0n ? -n : n) : rt;
    return [
      { kind: 'truncated', q: qt, r: rt },
      { kind: 'floored', q: fl ? qt - 1n : qt, r: fl ? rt + n : rt },
      { kind: 'euclidean', q: (a - re) / n, r: re },
    ];
  }
  const x = Number(a), m = Number(n);
  if (m === 0) return { error: 'The divisor cannot be zero.' };
  if (!Number.isFinite(x) || !Number.isFinite(m) || Math.abs(x / m) > 1e15) return { error: 'The quotient is too large for decimal values; use whole numbers.' };
  const qt = Math.trunc(x / m), qf = Math.floor(x / m);
  const rt = clean(x - qt * m), rf = clean(x - qf * m);
  const re = rt < 0 ? clean(rt + Math.abs(m)) : rt;
  return [
    { kind: 'truncated', q: qt, r: rt },
    { kind: 'floored', q: qf, r: rf },
    { kind: 'euclidean', q: Math.round((x - re) / m), r: re },
  ];
}

/** a^b mod n by square-and-multiply. Result in [0, |n|). */
export function modPow(a: bigint, b: bigint, n: bigint): bigint | { error: string } {
  if (n === 0n) return { error: 'The modulus cannot be zero.' };
  if (b < 0n) return { error: 'The exponent must be 0 or more.' };
  const m = n < 0n ? -n : n;
  if (m === 1n) return 0n;
  let base = ((a % m) + m) % m, e = b, r = 1n;
  while (e > 0n) {
    if (e & 1n) r = (r * base) % m;
    e >>= 1n;
    base = (base * base) % m;
  }
  return r;
}
