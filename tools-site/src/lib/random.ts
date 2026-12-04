// Cryptographically strong randomness with rejection sampling (no modulo bias).

/** Uniform integer in [0, n). n up to 2^32. */
export function randBelow(n: number): number {
  if (!Number.isInteger(n) || n <= 0 || n > 2 ** 32) throw new RangeError('n must be an integer in 1..2^32');
  if (n === 1) return 0;
  const limit = 2 ** 32 - (2 ** 32 % n); // largest multiple of n that fits
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % n;
  }
}

/** Uniform integer in [min, max], inclusive. Range may exceed 2^32 up to 2^53. */
export function randInt(min: number, max: number): number {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max < min) throw new RangeError('bad range');
  const span = max - min + 1;
  if (span <= 2 ** 32) return min + randBelow(span);
  // 53-bit path: combine two draws, reject above the largest multiple of span.
  const limit = 2 ** 53 - (2 ** 53 % span);
  for (;;) {
    const hi = randBelow(2 ** 21), lo = randBelow(2 ** 32);
    const x = hi * 2 ** 32 + lo;
    if (x < limit) return min + (x % span);
  }
}

/** Uniform float in [0, 1) with 53 bits. */
export function randFloat(): number {
  return (randBelow(2 ** 21) * 2 ** 32 + randBelow(2 ** 32)) / 2 ** 53;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randBelow(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick<T>(arr: readonly T[]): T {
  return arr[randBelow(arr.length)];
}
