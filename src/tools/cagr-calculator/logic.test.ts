import { describe, expect, it } from 'vitest';
import { cagr, validate, type Input } from './logic';

const base: Input = { start: 10000, end: 20000, years: 5 };

describe('cagr', () => {
  it('doubling in 5 years is 2^(1/5) − 1 = 14.8698 %', () => {
    const r = cagr(base);
    expect(r.cagr).toBeCloseTo(0.148698355, 8);
    expect(r.totalGrowth).toBe(1);
    expect(r.multiple).toBe(2);
    expect(r.change).toBe(10000);
  });

  it('round trip: compounding back at the CAGR reproduces the end value', () => {
    const r = cagr({ start: 1234.5, end: 9876.5, years: 7.25 });
    expect(1234.5 * (1 + r.cagr) ** 7.25).toBeCloseTo(9876.5, 6);
  });

  it('+50 % then −20 % over two years ≈ 9.54 % a year', () => {
    expect(cagr({ start: 100, end: 120, years: 2 }).cagr).toBeCloseTo(Math.sqrt(1.2) - 1, 12);
  });

  it('decline and total loss', () => {
    expect(cagr({ start: 100, end: 50, years: 1 }).cagr).toBeCloseTo(-0.5, 12);
    expect(cagr({ start: 100, end: 0, years: 3 }).cagr).toBe(-1);
  });

  it('no change is 0 %', () => {
    expect(cagr({ start: 5, end: 5, years: 10 }).cagr).toBe(0);
  });

  it('validates zero, negative, junk and extremes', () => {
    expect(validate({ ...base, start: 0 })).toMatch(/above zero/);
    expect(validate({ ...base, start: -100 })).toMatch(/above zero/);
    expect(validate({ ...base, end: -1 })).toMatch(/negative/);
    expect(validate({ ...base, years: 0 })).toMatch(/Years/);
    expect(validate({ ...base, years: NaN })).toMatch(/number/);
    expect(validate({ start: 1e-300, end: 1e300, years: 1 })).toMatch(/too far apart/);
    expect(validate({ start: 1e-300, end: 1e300, years: 100 })).toMatch(/too far apart/); // ratio overflows
    expect(validate(base)).toBeNull();
  });

  it('large but valid values stay finite', () => {
    const r = cagr({ start: 1, end: 1e15, years: 30 });
    expect(r.cagr).toBeCloseTo(10 ** 0.5 - 1, 9);
  });
});
