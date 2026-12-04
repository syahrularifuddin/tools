import { describe, expect, it } from 'vitest';
import { bounds, generate, validate, type Input } from './logic';
import { seeded } from './test-rng';

const base: Input = { min: 1, max: 100, count: 1, decimals: 0, unique: false };

describe('random number', () => {
  it('bounds scale decimals without float noise', () => {
    expect(bounds({ ...base, min: 0.1, max: 0.3, decimals: 1 })).toMatchObject({ lo: 1, hi: 3, size: 3 });
    expect(bounds({ ...base, min: -5, max: 5 })).toMatchObject({ lo: -5, hi: 5, size: 11 });
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, min: NaN })).toMatch(/numbers/);
    expect(validate({ ...base, min: 5, max: 1 })).toMatch(/greater/);
    expect(validate({ ...base, min: 1.5 })).toMatch(/whole/);
    expect(validate({ ...base, count: 0 })).toMatch(/Count/);
    expect(validate({ ...base, count: 2.5 })).toMatch(/Count/);
    expect(validate({ ...base, unique: true, count: 101 })).toMatch(/Only 100/);
    expect(validate({ ...base, unique: true, count: 100 })).toBeNull();
    expect(validate({ ...base, min: 0.11, max: 0.12, decimals: 1 })).toMatch(/No number/);
    expect(validate({ ...base, min: -1e300, max: 1e300 })).toMatch(/too large/);
    expect(validate({ ...base, min: 0, max: 2 ** 53 - 1 })).toBeNull();
  });

  it('is deterministic with an injected RNG', () => {
    const i = { ...base, count: 20 };
    expect(generate(i, seeded(7))).toEqual(generate(i, seeded(7)));
  });

  it('stays in range, including negatives and decimals', () => {
    const ints = generate({ ...base, min: -3, max: 3, count: 1000 }, seeded(1));
    expect(ints.every((n) => Number.isInteger(n) && n >= -3 && n <= 3)).toBe(true);
    expect(new Set(ints).size).toBe(7);
    const decs = generate({ ...base, min: 0, max: 1, count: 1000, decimals: 2 }, seeded(2));
    expect(decs.every((n) => n >= 0 && n <= 1 && Number(n.toFixed(2)) === n)).toBe(true);
  });

  it('unique draws never repeat; a full draw is a permutation', () => {
    const r = generate({ ...base, min: 1, max: 50, count: 50, unique: true }, seeded(3));
    expect([...r].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, k) => k + 1));
  });

  it('unique draws from a huge range are fast', () => {
    const t = performance.now();
    const r = generate({ ...base, min: 0, max: 2 ** 53 - 1, count: 10000, unique: true });
    expect(new Set(r).size).toBe(10000);
    expect(r.every(Number.isSafeInteger)).toBe(true);
    expect(performance.now() - t).toBeLessThan(500);
  });

  it('a d6 is uniform (60 000 crypto draws, each face within 5 %)', () => {
    const counts = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 6; k++) for (const n of generate({ ...base, min: 1, max: 6, count: 10000 })) counts[n - 1]++;
    for (const c of counts) expect(Math.abs(c - 10000)).toBeLessThan(500);
  });

  it('unique subsets are uniform: each of 5 values is in a 2-pick 40 % of the time', () => {
    const counts = [0, 0, 0, 0, 0];
    const rng = seeded(11);
    for (let k = 0; k < 20000; k++) for (const n of generate({ ...base, min: 1, max: 5, count: 2, unique: true }, rng)) counts[n - 1]++;
    for (const c of counts) expect(Math.abs(c / 20000 - 0.4)).toBeLessThan(0.02);
  });

  it('unique order is shuffled: the first element is uniform', () => {
    const first = [0, 0, 0];
    const rng = seeded(5);
    for (let k = 0; k < 9000; k++) first[generate({ ...base, min: 1, max: 3, count: 3, unique: true }, rng)[0] - 1]++;
    for (const c of first) expect(Math.abs(c - 3000)).toBeLessThan(200);
  });
});
