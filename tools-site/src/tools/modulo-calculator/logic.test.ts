import { describe, expect, it } from 'vitest';
import { mods, modPow, parseOperand, type Operand } from './logic';

const rs = (a: Operand, n: Operand) => {
  const r = mods(a, n);
  return 'error' in r ? r.error : r.map((x) => [x.q, x.r]);
};

describe('modulo', () => {
  it('positive operands agree', () => {
    expect(rs(17n, 5n)).toEqual([[3n, 2n], [3n, 2n], [3n, 2n]]);
  });
  it('negative dividend: -7 mod 3', () => {
    // truncated (JS %): -1; floored (Python %): 2; Euclidean: 2
    expect(rs(-7n, 3n)).toEqual([[-2n, -1n], [-3n, 2n], [-3n, 2n]]);
  });
  it('negative divisor: 7 mod -3', () => {
    expect(rs(7n, -3n)).toEqual([[-2n, 1n], [-3n, -2n], [-2n, 1n]]);
  });
  it('both negative: -7 mod -3', () => {
    expect(rs(-7n, -3n)).toEqual([[2n, -1n], [2n, -1n], [3n, 2n]]);
  });
  it('identity a = q·n + r holds for every convention', () => {
    for (const a of [-13n, -1n, 0n, 9n, 14n]) for (const n of [-5n, -2n, 3n, 7n]) {
      const r = mods(a, n);
      if ('error' in r) throw new Error();
      for (const row of r) expect((row.q as bigint) * n + (row.r as bigint)).toBe(a);
    }
  });
  it('huge integers stay exact', () => {
    const a = 10n ** 30n + 7n;
    expect(rs(a, 10n)).toEqual([[10n ** 29n, 7n], [10n ** 29n, 7n], [10n ** 29n, 7n]]);
  });
  it('decimals without noise', () => {
    expect(rs(5.5, 2)).toEqual([[2, 1.5], [2, 1.5], [2, 1.5]]);
    expect(rs(-5.5, 2)).toEqual([[-2, -1.5], [-3, 0.5], [-3, 0.5]]);
    expect(rs(0.3, 0.1)).toEqual([[3, 0], [3, 0], [3, 0]]); // exact decimals, not 2.9999999999999996
    expect(rs(0.7, 0.1)).toEqual([[7, 0], [7, 0], [7, 0]]);
  });
  it('errors', () => {
    expect(rs(5n, 0n)).toMatch(/zero/);
    expect(rs(5.5, 0)).toMatch(/zero/);
    expect(rs(1e300, 0.5)).toMatch(/too large/);
  });
  it('parses operands', () => {
    expect(parseOperand('1,000', 'en-US')).toBe(1000n);
    expect(parseOperand('123456789012345678901234567890', 'en-US')).toBe(123456789012345678901234567890n);
    expect(parseOperand('-7', 'en-US')).toBe(-7n);
    expect(parseOperand('2.5', 'en-US')).toBe(2.5);
    expect(parseOperand('1.000', 'id-ID')).toBe(1000n);
    expect(parseOperand('1e3', 'en-US')).toBe(1000);
    expect(parseOperand('abc', 'en-US')).toBeNull();
  });
  it('modular exponentiation', () => {
    expect(modPow(4n, 13n, 497n)).toBe(445n);
    expect(modPow(2n, 10n, 1000n)).toBe(24n);
    expect(modPow(-2n, 3n, 5n)).toBe(2n);
    expect(modPow(5n, 0n, 7n)).toBe(1n);
    expect(modPow(5n, 3n, 1n)).toBe(0n);
    expect(modPow(3n, 10n ** 18n, 1000000007n)).toBeTypeOf('bigint');
    expect(modPow(2n, -1n, 5n)).toHaveProperty('error');
    expect(modPow(2n, 1n, 0n)).toHaveProperty('error');
  });
  it('extremely small decimals', () => {
    expect(rs(1e-160, 3e-161)).toEqual([[3, 1e-161], [3, 1e-161], [3, 1e-161]]);
  });
  it('keeps all digits and extreme exponents', () => {
    expect(rs(999999999999999.5, 1)).toEqual([[999999999999999, 0.5], [999999999999999, 0.5], [999999999999999, 0.5]]);
    const r = mods(1.23e-307, 1e-307) as { r: number }[];
    expect(r[0].r).toBeCloseTo(2.3e-308, 320);
    expect(r[0].r / 2.3e-308).toBeCloseTo(1, 10);
  });
  it('whole numbers past 2^53 with a decimal divisor', () => {
    expect(rs(12345678901234567n, 100.5)[0]).toEqual([122842576131687, 23.5]);
  });
});
