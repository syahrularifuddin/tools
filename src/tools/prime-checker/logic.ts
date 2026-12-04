// Primality (Miller–Rabin) and factorisation (trial division + Pollard–Brent rho) with BigInt.
import { randInt } from '../../lib/random';
import { gcd } from '../gcd-lcm/logic';

export const MAX_DIGITS = 40;
/** Below this bound the first 13 prime bases make Miller–Rabin deterministic (Sorenson & Webster 2015). */
export const DET_LIMIT = 3317044064679887385961981n;
const DET_BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
/** Extra random bases above DET_LIMIT: error probability ≤ 4^−RANDOM_ROUNDS. */
export const RANDOM_ROUNDS = 32;

const SMALL: bigint[] = (() => {
  const n = 10000, sieve = new Uint8Array(n + 1), out: bigint[] = [];
  for (let i = 2; i <= n; i++) {
    if (sieve[i]) continue;
    out.push(BigInt(i));
    for (let j = i * i; j <= n; j += i) sieve[j] = 1;
  }
  return out;
})();
const SMALL_MAX = 10000n;

function modpow(b: bigint, e: bigint, m: bigint): bigint {
  let r = 1n;
  b %= m;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m;
    e >>= 1n;
    b = (b * b) % m;
  }
  return r;
}

function randomBase(n: bigint): bigint {
  let x = 0n;
  for (let i = 0; i < 5; i++) x = (x << 32n) | BigInt(randInt(0, 2 ** 32 - 1));
  return 2n + (x % (n - 3n));
}

export function isPrime(n: bigint): boolean {
  if (n < 2n) return false;
  for (const p of SMALL.slice(0, 60)) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n, s = 0;
  while (!(d & 1n)) { d >>= 1n; s++; }
  const bases = n < DET_LIMIT ? DET_BASES : [...DET_BASES, ...Array.from({ length: RANDOM_ROUNDS }, () => randomBase(n))];
  outer: for (const a of bases) {
    let x = modpow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let i = 1; i < s; i++) {
      x = (x * x) % n;
      if (x === n - 1n) continue outer;
    }
    return false;
  }
  return true;
}

/** Pollard's rho with Brent's cycle detection and batched gcds. Null if it gives up (deadline). */
function rho(n: bigint, deadline: number): bigint | null {
  if (!(n & 1n)) return 2n;
  for (let c = 1n; c < 64n; c++) {
    const f = (v: bigint) => (v * v + c) % n;
    let y = 2n, x = 2n, ys = 2n, g = 1n, q = 1n, r = 1;
    while (g === 1n) {
      x = y;
      for (let i = 0; i < r; i++) y = f(y);
      for (let k = 0; k < r && g === 1n; k += 128) {
        ys = y;
        for (let i = 0; i < Math.min(128, r - k); i++) { y = f(y); q = (q * (x > y ? x - y : y - x)) % n; }
        g = gcd(q, n);
        if (Date.now() > deadline) return null;
      }
      r *= 2;
    }
    if (g === n) {
      do { ys = f(ys); g = gcd(x > ys ? x - ys : ys - x, n); } while (g === 1n);
    }
    if (g !== n) return g;
  }
  return null;
}

export interface Factorisation { factors: [bigint, number][]; /** Composite parts not split before the deadline. */ left: bigint[] }

export function factorise(n: bigint, deadline = Date.now() + 4000): Factorisation {
  const map = new Map<bigint, number>();
  const add = (p: bigint) => map.set(p, (map.get(p) ?? 0) + 1);
  const left: bigint[] = [];
  for (const p of SMALL) {
    if (p * p > n) break;
    while (n % p === 0n) { add(p); n /= p; }
  }
  const stack = n > 1n ? [n] : [];
  while (stack.length) {
    const m = stack.pop() as bigint;
    if (m < SMALL_MAX * SMALL_MAX || isPrime(m)) { add(m); continue; } // no factor ≤ 10^4 left, so m < 10^8 is prime
    const d = rho(m, deadline);
    if (d) stack.push(d, m / d); else left.push(m);
  }
  return { factors: [...map].sort((a, b) => (a[0] < b[0] ? -1 : 1)), left };
}

export function nextPrime(n: bigint): bigint {
  let m = n < 2n ? 2n : n + 1n;
  while (!isPrime(m)) m++;
  return m;
}

export function prevPrime(n: bigint): bigint | null {
  for (let m = n - 1n; m >= 2n; m--) if (isPrime(m)) return m;
  return null;
}

/** Digits only; spaces, commas, dots and underscores between digits are ignored. */
export function parseInput(raw: string): bigint | { error: string } {
  const t = raw.trim().replace(/[\s,._']/g, '');
  if (!t) return { error: 'Enter a whole number.' };
  if (/^[-−]/.test(t)) return { error: 'Enter a whole number of 0 or more.' };
  if (!/^\+?\d+$/.test(t)) return { error: 'Enter a whole number using digits only.' };
  if (t.replace(/^\+?0+(?=\d)/, '').length > MAX_DIGITS) return { error: `Up to ${MAX_DIGITS} digits.` };
  return BigInt(t.replace('+', ''));
}

export interface Report {
  n: bigint; prime: boolean; certain: boolean;
  factors: [bigint, number][]; left: bigint[];
  /** Number of divisors, when the factorisation is complete. */
  divisors: bigint | null;
  next: bigint; prev: bigint | null;
}

export function analyse(n: bigint, budgetMs = 4000): Report {
  const prime = isPrime(n);
  const { factors, left } = n < 2n ? { factors: [], left: [] } : prime ? { factors: [[n, 1]] as [bigint, number][], left: [] } : factorise(n, Date.now() + budgetMs);
  return {
    n, prime, certain: n < DET_LIMIT, factors, left,
    divisors: n === 0n || left.length ? null : factors.reduce((acc, [, e]) => acc * BigInt(e + 1), 1n),
    next: nextPrime(n), prev: prevPrime(n),
  };
}
