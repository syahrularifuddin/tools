import { describe, expect, it } from 'vitest';
import { parseList, describe as stats, quantile, sum, validate, ignored, decimalSep, percentRank } from './logic';

describe('list parsing', () => {
  it('en-US: commas, spaces, new lines', () => {
    expect(parseList('1, 2,3\n4\t5;6', 'en-US').values).toEqual([1, 2, 3, 4, 5, 6]);
    expect(parseList('1.5 -2 1e3 abc', 'en-US')).toEqual({ values: [1.5, -2, 1000], bad: ['abc'] });
  });
  it('en-US: thousands grouping in a space or line separated list', () => {
    expect(parseList('1,000 2,500', 'en-US').values).toEqual([1000, 2500]);
    expect(parseList('1,234,567.5\n-12,000, 3', 'en-US').values).toEqual([1234567.5, -12000, 3]);
    expect(parseList('1,2,3', 'en-US').values).toEqual([1, 2, 3]);
    expect(parseList('1,000,2,500', 'en-US').values).toEqual([1, 0, 2, 500]); // no spaces: commas separate
    expect(parseList('1,2 3,45', 'en-US').values).toEqual([1, 2, 3, 45]);
  });
  it('id-ID: comma is the decimal mark', () => {
    expect(decimalSep('id-ID')).toBe(',');
    expect(parseList('1,5 2,25\n3', 'id-ID').values).toEqual([1.5, 2.25, 3]);
    expect(parseList('1,5, 2,5', 'id-ID').values).toEqual([1.5, 2.5]);
    expect(parseList('1.234,5', 'id-ID').values).toEqual([1234.5]);
  });
  it('validation', () => {
    expect(validate(parseList('', 'en-US'))).toMatch(/Enter/);
    expect(validate(parseList('x y', 'en-US'))).toMatch(/Enter/);
    expect(validate(parseList('1 x', 'en-US'))).toBeNull();
    expect(ignored(['x'])).toMatch(/one entry/);
    expect(ignored([])).toBe('');
  });
});

describe('statistics', () => {
  it('textbook set 2 4 4 4 5 5 7 9', () => {
    const s = stats([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(s.mean).toBe(5);
    expect(s.sdP).toBe(2);
    expect(s.varS).toBeCloseTo(32 / 7, 12);
    expect(s.sdS).toBeCloseTo(2.138089935, 9);
    expect(s.median).toBe(4.5);
    expect(s.modes).toEqual([4]);
    expect(s.range).toBe(7);
    expect(s.sum).toBe(40);
  });
  it('quartiles match Excel PERCENTILE.INC / QUARTILE.INC', () => {
    const s = stats([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(s.q1).toBe(3.25);
    expect(s.q3).toBe(7.75);
    expect(s.iqr).toBe(4.5);
    expect(quantile([1, 2, 3, 4], 0.9)).toBeCloseTo(3.7, 12);
    expect(quantile([7], 0.3)).toBe(7);
  });
  it('outliers by 1.5 × IQR fences', () => {
    expect(stats([1, 2, 3, 4, 5, 6, 7, 8, 9, 100]).outliers).toEqual([100]);
  });
  it('skewness matches Excel SKEW', () => {
    expect(stats([1, 2, 3, 10]).skew).toBeCloseTo(1.763633, 5);
    expect(stats([5, 5, 5]).skew).toBeNaN();
  });
  it('means', () => {
    const s = stats([1, 2, 4]);
    expect(s.geo).toBeCloseTo(2, 12);
    expect(s.harm).toBeCloseTo(12 / 7, 12);
    expect(stats([-1, 2]).geo).toBeNaN();
  });
  it('multimodal and no mode', () => {
    expect(stats([1, 1, 2, 2, 3]).modes).toEqual([1, 2]);
    expect(stats([1, 2, 3]).modes).toEqual([]);
  });
  it('single value', () => {
    const s = stats([42]);
    expect(s.mean).toBe(42);
    expect(s.sdS).toBeNaN();
    expect(s.sdP).toBe(0);
  });
  it('stable variance with a huge offset', () => {
    const s = stats([1e9 + 4, 1e9 + 7, 1e9 + 13, 1e9 + 16]);
    expect(s.varS).toBeCloseTo(30, 6);
  });
  it('compensated sum', () => {
    expect(sum(Array(10).fill(0.1))).toBe(1);
  });
});

describe('percentile rank', () => {
  it('mid-rank definition (known answers)', () => {
    const s = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(percentRank(s, 5)).toBe(45);
    expect(percentRank(s, 0)).toBe(0);
    expect(percentRank(s, 11)).toBe(100);
    expect(percentRank([2, 4, 4, 4, 5, 5, 7, 9], 4)).toBe(31.25); // (1 below + 3/2 equal) / 8
    expect(quantile(s, 0.9)).toBeCloseTo(9.1, 12);
  });
});
