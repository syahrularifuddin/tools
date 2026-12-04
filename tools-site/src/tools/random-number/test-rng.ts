// Test-only: a seeded stand-in for lib/random with the same API, so tests are deterministic.
// Used by the logic tests of all random tools.
import type * as random from '../../lib/random';

export type Rng = typeof random;

export function seeded(seed = 1): Rng {
  let a = seed >>> 0;
  const u32 = () => { // mulberry32
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  const randBelow = (n: number) => {
    const limit = 2 ** 32 - (2 ** 32 % n);
    for (;;) { const x = u32(); if (x < limit) return x % n; }
  };
  const randInt = (min: number, max: number) => {
    const span = max - min + 1;
    if (span <= 2 ** 32) return min + randBelow(span);
    const limit = 2 ** 53 - (2 ** 53 % span);
    for (;;) { const x = randBelow(2 ** 21) * 2 ** 32 + u32(); if (x < limit) return min + (x % span); }
  };
  const shuffle = <T>(arr: readonly T[]): T[] => {
    const b = arr.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = randBelow(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  };
  return {
    randBelow, randInt, shuffle,
    randFloat: () => (randBelow(2 ** 21) * 2 ** 32 + u32()) / 2 ** 53,
    pick: <T>(arr: readonly T[]): T => arr[randBelow(arr.length)],
  };
}
