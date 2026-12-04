// Exact rational arithmetic with BigInt. A Frac is always reduced with a positive denominator.
import { clean } from '../../lib/num';
import { gcd, babs } from '../gcd-lcm/logic';

export interface Frac { n: bigint; d: bigint }
export type Op = '+' | '-' | '*' | '/';

export function frac(n: bigint, d = 1n): Frac {
  if (d === 0n) throw new RangeError('zero denominator');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}

export function apply(a: Frac, op: Op, b: Frac): Frac {
  switch (op) {
    case '+': return frac(a.n * b.d + b.n * a.d, a.d * b.d);
    case '-': return frac(a.n * b.d - b.n * a.d, a.d * b.d);
    case '*': return frac(a.n * b.n, a.d * b.d);
    case '/': return frac(a.n * b.d, a.d * b.n);
  }
}

/**
 * Exact decimal: "12.345", "-.5", "3", and repeating notation "0.1(6)" = 1/6.
 * `dec` is the decimal mark accepted besides "." (pass "," for comma locales).
 */
export function parseDecimal(s: string, dec = '.'): Frac | null {
  const t = s.trim().replace(/[−–]/g, '-');
  const re = dec === ',' ? /^([+-]?)(\d*)(?:[.,](\d*)(?:\((\d+)\))?)?$/ : /^([+-]?)(\d*)(?:\.(\d*)(?:\((\d+)\))?)?$/;
  const m = re.exec(t);
  if (!m || !(m[2] || m[3] || m[4]) || t.length > 400) return null;
  const int = m[2] || '0', nr = m[3] || '', rep = m[4] || '';
  let f: Frac;
  if (!rep) f = frac(BigInt(int + nr), 10n ** BigInt(nr.length));
  else {
    const whole = BigInt(int + nr + rep), head = BigInt(int + nr);
    f = frac(whole - head, 10n ** BigInt(nr.length + rep.length) - 10n ** BigInt(nr.length));
  }
  return m[1] === '-' ? { n: -f.n, d: f.d } : f;
}

/** "3/4", "1 2/3", "-1 2/3", "0.75", "1.5/2", "-5". Null for junk or a zero denominator. */
export function parseFrac(s: string, dec = '.'): Frac | null {
  const t = s.trim().replace(/[−–]/g, '-').replace(/\s+/g, ' ');
  const mixed = /^([+-]?)(\d+) (\d+) ?\/ ?(\d+)$/.exec(t);
  if (mixed) {
    const d = BigInt(mixed[4]);
    if (d === 0n) return null;
    const f = frac(BigInt(mixed[2]) * d + BigInt(mixed[3]), d);
    return mixed[1] === '-' ? { n: -f.n, d: f.d } : f;
  }
  const slash = t.split('/');
  if (slash.length === 2) {
    const p = parseDecimal(slash[0], dec), q = parseDecimal(slash[1], dec);
    if (!p || !q || q.n === 0n) return null;
    return apply(p, '/', q);
  }
  return slash.length === 1 ? parseDecimal(t, dec) : null;
}

/** Exact fraction of a JS number as written (0.1 -> 1/10, 1e-7 -> 1/10000000). */
/** A double as an exact fraction of its decimal text. `exact` keeps all 17 digits instead of rounding to 15. */
export function numToFrac(x: number, exact = false): Frac {
  const [mant, e = '0'] = String(exact ? x : clean(x)).split('e');
  const f = parseDecimal(mant) as Frac;
  const k = Number(e);
  return k >= 0 ? frac(f.n * 10n ** BigInt(k), f.d) : frac(f.n, f.d * 10n ** BigInt(-k));
}

export function toMixed(f: Frac): { sign: string; whole: bigint; n: bigint; d: bigint } {
  const a = babs(f.n);
  return { sign: f.n < 0n ? '-' : '', whole: a / f.d, n: a % f.d, d: f.d };
}

export function fracText(f: Frac): string {
  return f.d === 1n ? String(f.n) : `${f.n}/${f.d}`;
}

export function mixedText(f: Frac): string {
  const m = toMixed(f);
  if (m.n === 0n) return `${m.sign}${m.whole}`;
  return m.whole === 0n ? `${m.sign}${m.n}/${m.d}` : `${m.sign}${m.whole} ${m.n}/${m.d}`;
}

/**
 * Decimal expansion by long division. A repeating block is written in parentheses:
 * 1/6 = "0.1(6)", 1/7 = "0.(142857)". Expansions longer than `max` digits end in "…".
 */
export function toDecimal(f: Frac, max = 100): { text: string; repeating: boolean; truncated: boolean } {
  const sign = f.n < 0n ? '-' : '';
  const a = babs(f.n);
  const int = a / f.d;
  let r = a % f.d;
  if (r === 0n) return { text: sign + int, repeating: false, truncated: false };
  const digits: string[] = [];
  const seen = new Map<bigint, number>();
  while (r !== 0n && digits.length < max) {
    if (seen.has(r)) {
      const i = seen.get(r) as number;
      return { text: `${sign}${int}.${digits.slice(0, i).join('')}(${digits.slice(i).join('')})`, repeating: true, truncated: false };
    }
    seen.set(r, digits.length);
    r *= 10n;
    digits.push(String(r / f.d));
    r %= f.d;
  }
  const truncated = r !== 0n;
  return { text: `${sign}${int}.${digits.join('')}${truncated ? '…' : ''}`, repeating: false, truncated };
}

export function toNumber(f: Frac): number {
  return Number((f.n * 10n ** 20n) / f.d) / 1e20;
}
