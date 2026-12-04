import { describe, expect, it } from 'vitest';
import { seeded } from '../random-number/test-rng';
import {
  AMBIGUOUS, SETS, countPasswords, durationFromLog10, entropyBits, generatePassword, log10CrackSeconds, log2Big, pools, strength, validate, type PwOpts,
} from './logic';

const all: PwOpts = { length: 20, upper: true, lower: true, digits: true, symbols: true, noAmbiguous: false };

describe('countPasswords', () => {
  it('matches brute force on small alphabets', () => {
    // sets {a,b} and {x,y,z}, length 3: 5^3 − 3^3 − 2^3 = 90
    expect(countPasswords([2, 3], 3)).toBe(90n);
    const sets = [['a', 'b'], ['x', 'y', 'z'], ['1']];
    const chars = sets.flat();
    for (const L of [3, 4, 5]) {
      let n = 0;
      const rec = (s: string) => {
        if (s.length === L) { if (sets.every((set) => set.some((c) => s.includes(c)))) n++; return; }
        for (const c of chars) rec(s + c);
      };
      rec('');
      expect(countPasswords([2, 3, 1], L)).toBe(BigInt(n));
    }
  });
  it('is just size^L for a single set', () => {
    expect(countPasswords([10], 4)).toBe(10000n);
  });
});

describe('entropy', () => {
  it('log2 of big integers', () => {
    expect(log2Big(1024n)).toBe(10);
    expect(log2Big(2n ** 200n)).toBeCloseTo(200, 10);
    expect(log2Big(3n ** 100n)).toBeCloseTo(100 * Math.log2(3), 8);
    expect(log2Big(0n)).toBe(-Infinity);
  });
  it('is a little under length × log2(pool) when every set must appear', () => {
    const bits = entropyBits(all);
    expect(bits).toBeLessThan(20 * Math.log2(90));
    expect(bits).toBeGreaterThan(20 * Math.log2(90) - 1);
    expect(entropyBits({ ...all, upper: false, lower: false, symbols: false, length: 6 })).toBeCloseTo(Math.log2(1e6), 10);
  });
  it('rates strength', () => {
    expect(strength(30)).toBe(0);
    expect(strength(59.9)).toBe(1);
    expect(strength(70)).toBe(2);
    expect(strength(95)).toBe(3);
    expect(strength(129)).toBe(4);
  });
  it('estimates crack time', () => {
    // 2^40 space at 1e10/s: half of it ≈ 55 s
    expect(durationFromLog10(log10CrackSeconds(40))).toBe('55 seconds');
    expect(durationFromLog10(log10CrackSeconds(10))).toBe('less than a second');
    expect(durationFromLog10(Math.log10(7200))).toBe('2 hours');
    expect(durationFromLog10(Math.log10(31_557_600))).toBe('1 year');
    expect(durationFromLog10(log10CrackSeconds(128))).toMatch(/^5\.4 × 10²⁰ years$/);
  });
});

describe('generatePassword', () => {
  it('has the right length and every chosen kind', () => {
    const rng = seeded(5);
    for (let i = 0; i < 200; i++) {
      const pw = generatePassword({ ...all, length: 4 }, rng);
      expect(pw).toHaveLength(4);
      for (const set of Object.values(SETS)) expect([...pw].some((c) => set.includes(c))).toBe(true);
    }
  });
  it('drops ambiguous characters', () => {
    const p = pools({ ...all, noAmbiguous: true }).flat();
    for (const c of AMBIGUOUS) expect(p).not.toContain(c);
    const pw = generatePassword({ ...all, length: 200, noAmbiguous: true }, seeded(2));
    for (const c of AMBIGUOUS) expect(pw).not.toContain(c);
  });
  it('uses only chosen sets', () => {
    expect(generatePassword({ ...all, upper: false, lower: false, symbols: false, length: 30 }, seeded(4))).toMatch(/^\d{30}$/);
  });
  it('differs each time with real randomness', () => {
    expect(generatePassword(all)).not.toBe(generatePassword(all));
  });
});

describe('validate', () => {
  it('needs a set and a sensible length', () => {
    expect(validate(all)).toBeNull();
    expect(validate({ ...all, upper: false, lower: false, digits: false, symbols: false })).toMatch(/at least one kind/);
    expect(validate({ ...all, length: 3 })).toMatch(/4 to 256/);
    expect(validate({ ...all, length: 257 })).toMatch(/4 to 256/);
    expect(validate({ ...all, length: NaN })).toMatch(/Length/);
    expect(validate({ ...all, length: 4.5 })).toMatch(/Length/);
  });
});
