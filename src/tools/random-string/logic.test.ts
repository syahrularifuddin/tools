import { describe, expect, it } from 'vitest';
import { seeded } from '../random-number/test-rng';
import { alphabet, easyPinCount, entropyBits, fromLog10, generate, isEasyPin, log10IdsForCollision, validate } from './logic';

describe('alphabet', () => {
  it('has the expected sizes', () => {
    expect(alphabet('alnum').length).toBe(62);
    expect(alphabet('nanoid').length).toBe(64);
    expect(alphabet('hex').join('')).toBe('0123456789abcdef');
    expect(alphabet('digits').length).toBe(10);
  });
  it('dedupes a custom alphabet by visible character', () => {
    expect(alphabet('custom', 'aabbc')).toEqual(['a', 'b', 'c']);
    expect(alphabet('custom', '😀😀x')).toEqual(['😀', 'x']);
    expect(alphabet('custom', '👍🏽👍x👍🏽🇮🇩')).toEqual(['👍🏽', '👍', 'x', '🇮🇩']);
  });
});

describe('generate', () => {
  it('draws only from the alphabet, at the right length', () => {
    const chars = alphabet('hex');
    const out = generate({ chars, length: 40, count: 50 }, seeded(3));
    expect(out).toHaveLength(50);
    for (const s of out) expect(s).toMatch(/^[0-9a-f]{40}$/);
  });
  it('is roughly uniform', () => {
    const counts = new Map<string, number>();
    for (const s of generate({ chars: ['a', 'b', 'c', 'd'], length: 1000, count: 20 }, seeded(9))) for (const c of s) counts.set(c, (counts.get(c) ?? 0) + 1);
    for (const n of counts.values()) expect(Math.abs(n / 20000 - 0.25)).toBeLessThan(0.02);
  });
  it('real randomness differs between calls', () => {
    const [a, b] = generate({ chars: alphabet('alnum'), length: 21, count: 2 });
    expect(a).not.toBe(b);
  });
  it('skips easy PINs when asked', () => {
    const pins = generate({ chars: alphabet('digits'), length: 3, count: 3000, avoidEasy: true }, seeded(1));
    expect(pins.some(isEasyPin)).toBe(false);
  });
});

describe('PINs', () => {
  it('spots easy PINs', () => {
    for (const p of ['0000', '1234', '9876', '1212', '123123', '6789', '3210']) expect(isEasyPin(p)).toBe(true);
    for (const p of ['1235', '9078', '1221', '5824', '123124']) expect(isEasyPin(p)).toBe(false);
  });
  it('counts easy PINs exactly (brute force check)', () => {
    for (const len of [3, 4, 5, 6]) {
      let n = 0;
      for (let i = 0; i < 10 ** len; i++) if (isEasyPin(String(i).padStart(len, '0'))) n++;
      expect(easyPinCount(len)).toBe(n);
    }
  });
});

describe('entropy and collisions', () => {
  it('computes bits', () => {
    expect(entropyBits(64, 21)).toBe(126); // Nano ID default
    expect(entropyBits(16, 32)).toBe(128);
    expect(entropyBits(62, 20)).toBeCloseTo(119.08, 2);
    expect(entropyBits(10, 4, true)).toBeCloseTo(Math.log2(10000 - 114), 10);
  });
  it('matches the birthday problem', () => {
    // 23 people for a 50% chance of a shared birthday
    expect(10 ** log10IdsForCollision(Math.log2(365), 0.5)).toBeCloseTo(22.49, 1);
    // 122 random bits (UUID v4): about 3.3 × 10^17 for 1%
    expect(fromLog10(log10IdsForCollision(122))).toBe('3.3 × 10¹⁷');
  });
  it('formats from log10', () => {
    expect(fromLog10(2)).toBe('100');
    expect(fromLog10(5.99999)).toBe('999977');
    expect(fromLog10(18.2)).toBe('1.6 × 10¹⁸');
    expect(fromLog10(6.99999)).toBe('1 × 10⁷');
    expect(fromLog10(NaN)).toBe('—');
  });
});

describe('validate', () => {
  const chars = alphabet('alnum');
  it('accepts normal input and rejects bad input', () => {
    expect(validate({ chars, length: 16, count: 5 })).toBeNull();
    expect(validate({ chars: ['a'], length: 16, count: 5 })).toMatch(/2 different/);
    expect(validate({ chars, length: 0, count: 5 })).toMatch(/Length/);
    expect(validate({ chars, length: NaN, count: 5 })).toMatch(/Length/);
    expect(validate({ chars, length: 5, count: 0 })).toMatch(/How many/);
    expect(validate({ chars, length: 13, count: 1 }, true)).toMatch(/3 to 12/);
    expect(validate({ chars, length: 2, count: 1 }, true)).toMatch(/3 to 12/);
  });
});
