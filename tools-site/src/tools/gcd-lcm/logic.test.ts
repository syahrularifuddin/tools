import { describe, expect, it } from 'vitest';
import { gcd, lcm, euclidSteps, parseInts, validate, gcdLcm } from './logic';

describe('gcd / lcm', () => {
  it('known answers', () => {
    expect(gcd(48n, 180n)).toBe(12n);
    expect(lcm(48n, 180n)).toBe(720n);
    expect(gcdLcm([84n, 126n])).toEqual({ gcd: 42n, lcm: 252n });
    expect(gcdLcm([12n, 18n, 30n])).toEqual({ gcd: 6n, lcm: 180n });
  });
  it('negatives and zero', () => {
    expect(gcd(-12n, 18n)).toBe(6n);
    expect(lcm(-4n, 6n)).toBe(12n);
    expect(gcd(0n, 7n)).toBe(7n);
    expect(gcd(0n, 0n)).toBe(0n);
    expect(lcm(0n, 7n)).toBe(0n);
  });
  it('coprime and huge', () => {
    expect(gcd(17n, 31n)).toBe(1n);
    const a = 2n ** 127n - 1n, b = 2n ** 89n - 1n; // Mersenne primes
    expect(gcd(a * 3n, a * 5n)).toBe(a);
    expect(lcm(a, b)).toBe(a * b);
  });
  it('Euclid steps', () => {
    const s = euclidSteps(48n, 180n);
    expect(s.map((x) => [x.a, x.b, x.q, x.r])).toEqual([[180n, 48n, 3n, 36n], [48n, 36n, 1n, 12n], [36n, 12n, 3n, 0n]]);
    expect(euclidSteps(5n, 0n)).toEqual([]);
  });
  it('parses and validates', () => {
    expect(parseInts('12, 18;  -30\n4').values).toEqual([12n, 18n, -30n, 4n]);
    expect(validate(parseInts('12 abc 1.5'))).toMatch(/abc, 1.5/);
    expect(validate(parseInts('12'))).toMatch(/two/);
    expect(validate(parseInts(''))).toMatch(/two/);
    expect(validate(parseInts('3 4'))).toBeNull();
  });
});
