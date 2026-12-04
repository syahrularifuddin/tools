import { describe, expect, it } from 'vitest';
import { frac, apply, parseFrac, parseDecimal, numToFrac, toDecimal, mixedText, fracText, toNumber } from './logic';

const p = (s: string, dec = '.') => { const f = parseFrac(s, dec); return f ? fracText(f) : null; };

describe('fraction parsing', () => {
  it('forms', () => {
    expect(p('3/4')).toBe('3/4');
    expect(p('6/8')).toBe('3/4');
    expect(p('1 2/3')).toBe('5/3');
    expect(p('-1 2/3')).toBe('-5/3');
    expect(p('−2/-4')).toBe('1/2');
    expect(p('0.75')).toBe('3/4');
    expect(p('1.5/2')).toBe('3/4');
    expect(p('-5')).toBe('-5');
    expect(p('.5')).toBe('1/2');
    expect(p('1,5', ',')).toBe('3/2');
  });
  it('rejects junk and zero denominators', () => {
    expect(p('')).toBeNull();
    expect(p('abc')).toBeNull();
    expect(p('1/0')).toBeNull();
    expect(p('1 2/0')).toBeNull();
    expect(p('1/2/3')).toBeNull();
    expect(p('1,5')).toBeNull();
  });
  it('repeating decimals', () => {
    expect(fracText(parseDecimal('0.(3)')!)).toBe('1/3');
    expect(fracText(parseDecimal('0.1(6)')!)).toBe('1/6');
    expect(fracText(parseDecimal('0.(142857)')!)).toBe('1/7');
    expect(fracText(parseDecimal('1.(9)')!)).toBe('2');
  });
});

describe('fraction arithmetic', () => {
  it('known answers', () => {
    const a = frac(5n, 3n), b = frac(3n, 4n);
    expect(fracText(apply(a, '+', b))).toBe('29/12');
    expect(fracText(apply(a, '-', b))).toBe('11/12');
    expect(fracText(apply(a, '*', b))).toBe('5/4');
    expect(fracText(apply(a, '/', b))).toBe('20/9');
    expect(fracText(apply(frac(1n, 2n), '-', frac(1n, 2n)))).toBe('0');
    expect(() => apply(a, '/', frac(0n))).toThrow();
  });
  it('huge values stay exact', () => {
    const big = frac(10n ** 30n + 1n, 3n);
    expect(fracText(apply(big, '*', frac(3n)))).toBe(String(10n ** 30n + 1n));
  });
  it('mixed numbers', () => {
    expect(mixedText(frac(29n, 12n))).toBe('2 5/12');
    expect(mixedText(frac(-5n, 3n))).toBe('-1 2/3');
    expect(mixedText(frac(-1n, 3n))).toBe('-1/3');
    expect(mixedText(frac(4n))).toBe('4');
  });
  it('decimal expansion with repeating notation', () => {
    expect(toDecimal(frac(29n, 12n)).text).toBe('2.41(6)');
    expect(toDecimal(frac(1n, 7n)).text).toBe('0.(142857)');
    expect(toDecimal(frac(-1n, 8n)).text).toBe('-0.125');
    expect(toDecimal(frac(1n, 97n), 50)).toMatchObject({ truncated: true });
    expect(toDecimal(frac(1n, 97n), 100).text).toMatch(/^0\.\(010309/);
  });
  it('number round trips', () => {
    expect(fracText(numToFrac(0.1))).toBe('1/10');
    expect(fracText(numToFrac(1e-7))).toBe('1/10000000');
    expect(fracText(numToFrac(2.5e21))).toBe('2500000000000000000000');
    expect(toNumber(frac(1n, 3n))).toBeCloseTo(1 / 3, 15);
  });
});
