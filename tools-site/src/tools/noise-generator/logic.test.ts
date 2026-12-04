import { describe, expect, it } from 'vitest';
import { whiteFrom, colour, seamless, rms, secondsLeft } from './logic';

// Deterministic 32-bit words (xorshift32) so the tests don't depend on randomness.
function words(n: number, seed = 2463534242): Uint32Array {
  const out = new Uint32Array(n);
  let x = seed;
  for (let i = 0; i < n; i++) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    out[i] = x;
  }
  return out;
}

/** Correlation between neighbouring samples: ~0 for white, close to 1 for brown. */
function lag1(x: Float32Array): number {
  let num = 0, den = 0;
  for (let i = 1; i < x.length; i++) { num += x[i] * x[i - 1]; den += x[i] * x[i]; }
  return num / den;
}

describe('noise', () => {
  const white = whiteFrom(words(48000));

  it('white samples are in [-1, 1) with uniform RMS ≈ 1/√3', () => {
    expect(Math.min(...white)).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...white)).toBeLessThan(1);
    expect(rms(white)).toBeCloseTo(1 / Math.sqrt(3), 2);
    expect(whiteFrom(new Uint32Array([0, 2 ** 31]))).toEqual(new Float32Array([-1, 0]));
  });

  it('colours get smoother: white < pink < brown', () => {
    const [w, p, b] = (['white', 'pink', 'brown'] as const).map((k) => lag1(colour(white, k)));
    expect(Math.abs(w)).toBeLessThan(0.05);
    expect(p).toBeGreaterThan(0.5);
    expect(b).toBeGreaterThan(0.95);
  });

  it('loops seamlessly at the target level', () => {
    for (const k of ['white', 'pink', 'brown'] as const) {
      const x = seamless(colour(white, k), 2400);
      expect(x.length).toBe(48000 - 2400);
      expect(rms(x)).toBeCloseTo(0.25, 1);
      expect(x.every((v) => Number.isFinite(v) && v >= -1 && v <= 1)).toBe(true);
    }
    const brown = seamless(colour(white, 'brown'), 2400);
    const step = Math.abs(brown[0] - brown[brown.length - 1]);
    const typical = brown.slice(1).reduce((s, v, i) => s + Math.abs(v - brown[i]), 0) / (brown.length - 1);
    expect(step).toBeLessThan(typical * 6); // the seam looks like any other step
  });

  it('timer', () => {
    expect(secondsLeft(10_500, 0)).toBe(11);
    expect(secondsLeft(0, 5)).toBe(0);
  });
});
