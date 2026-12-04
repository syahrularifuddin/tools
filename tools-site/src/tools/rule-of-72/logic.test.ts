import { describe, expect, it } from 'vitest';
import { rateToDouble, validateRate, validateYears, yearsToDouble } from './logic';

describe('years to double', () => {
  it('8 %: exact 9.006 years, rule of 72 gives 9', () => {
    const d = yearsToDouble(0.08);
    expect(d.exact).toBeCloseTo(9.006468, 5);
    expect(1.08 ** d.exact).toBeCloseTo(2, 12); // independent check
    expect(d.estimates.map((e) => e.value)).toEqual([9, 8.75, 69.3 / 8]);
  });

  it('1 %: rule of 70 beats rule of 72 at low rates', () => {
    const d = yearsToDouble(0.01);
    const err = d.estimates.map((e) => Math.abs(e.value - d.exact));
    expect(err[1]).toBeLessThan(err[0]);
  });

  it('100 % doubles in exactly one year', () => {
    expect(yearsToDouble(1).exact).toBeCloseTo(1, 12);
  });

  it('tiny rate stays accurate (log1p)', () => {
    expect(yearsToDouble(1e-9).exact).toBeCloseTo(Math.LN2 / 1e-9, -2);
  });
});

describe('rate to double', () => {
  it('10 years needs 2^(0.1) − 1 = 7.177 %', () => {
    const d = rateToDouble(10);
    expect(d.exact).toBeCloseTo(0.0717735, 7);
    expect((1 + d.exact) ** 10).toBeCloseTo(2, 12);
    expect(d.estimates[0].value).toBeCloseTo(0.072, 12);
  });

  it('1 year needs 100 %', () => {
    expect(rateToDouble(1).exact).toBeCloseTo(1, 12);
  });
});

describe('validation', () => {
  it('rejects zero, negative, junk and extremes', () => {
    expect(validateRate(0)).toMatch(/never doubles/);
    expect(validateRate(-0.05)).toMatch(/never doubles/);
    expect(validateRate(NaN)).toMatch(/number/);
    expect(validateRate(11)).toMatch(/1000/);
    expect(validateRate(0.08)).toBeNull();
    expect(validateYears(0)).toMatch(/between/);
    expect(validateYears(1e6)).toMatch(/between/);
    expect(validateYears(NaN)).toMatch(/years/);
    expect(validateYears(10)).toBeNull();
  });
});
