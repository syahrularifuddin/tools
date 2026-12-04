// Exact factorials with BigInt, multiplied by binary splitting so the big products stay balanced.

export const MAX_N = 10000;

/** Product of the arithmetic sequence start, start − step, … (count terms). */
function prod(start: number, count: number, step: number): bigint {
  if (count <= 0) return 1n;
  if (count <= 16) {
    let r = 1n;
    for (let i = 0; i < count; i++) r *= BigInt(start - i * step);
    return r;
  }
  const half = count >> 1;
  return prod(start, half, step) * prod(start - half * step, count - half, step);
}

export function factorial(n: number): bigint {
  return n < 2 ? 1n : prod(n, n - 1, 1);
}

/** n!! = n · (n − 2) · (n − 4) · … down to 1 or 2. */
export function doubleFactorial(n: number): bigint {
  return n < 2 ? 1n : prod(n, Math.floor((n + 1) / 2), 2);
}

export function validate(n: number): string | null {
  if (!Number.isFinite(n)) return 'Enter a whole number.';
  if (!Number.isInteger(n) || n < 0) return 'Factorials need a whole number of 0 or more.';
  if (n > MAX_N) return `Up to ${MAX_N.toLocaleString('en')}.`;
  return null;
}

/** Leading digits and power of ten: 15511210043330985984000000 -> { mant: 1.551121004, exp: 25 }. */
export function sci(digits: string, sig = 10): { mant: number; exp: number } {
  let mant = Number(Number(`${digits[0]}.${digits.slice(1, 17) || '0'}`).toPrecision(sig));
  let exp = digits.length - 1;
  if (mant >= 10) { mant /= 10; exp++; }
  return { mant, exp };
}

export interface Result { digits: string; length: number; zeros: number; mant: number; exp: number }

export function compute(n: number, double = false): Result {
  const digits = String(double ? doubleFactorial(n) : factorial(n));
  return { digits, length: digits.length, zeros: digits.length - digits.replace(/0+$/, '').length, ...sci(digits) };
}

/** Trailing zeros of n! by Legendre's formula: Σ ⌊n / 5^k⌋. */
export function trailingZeros(n: number): number {
  let z = 0;
  for (let p = 5; p <= n; p *= 5) z += Math.floor(n / p);
  return z;
}
