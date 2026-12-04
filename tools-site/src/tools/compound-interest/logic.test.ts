import { describe, expect, it } from 'vitest';
import { compound, effectiveAnnual, validate, type Input } from './logic';

const base: Input = { principal: 10000, rate: 0.05, years: 10, compounding: 'monthly', contribution: 0, contribFreq: 'monthly', atStart: false };

describe('compound interest', () => {
  it('matches A = P(1 + r/n)^(nt) with no contributions', () => {
    const r = compound(base);
    expect(r.balance).toBeCloseTo(10000 * (1 + 0.05 / 12) ** 120, 6);
    expect(r.balance.toFixed(2)).toBe('16470.09');
    expect(r.rows).toHaveLength(10);
  });

  it('ordinary annuity: 1000/yr at 10 % for 3 years = 3310', () => {
    const r = compound({ ...base, principal: 0, rate: 0.1, years: 3, compounding: 'yearly', contribution: 1000, contribFreq: 'yearly' });
    expect(r.balance).toBeCloseTo(3310, 9);
    expect(r.totalDeposits).toBe(3000);
    expect(r.totalInterest).toBeCloseTo(310, 9);
  });

  it('annuity due adds one period of growth: 3641', () => {
    const r = compound({ ...base, principal: 0, rate: 0.1, years: 3, compounding: 'yearly', contribution: 1000, contribFreq: 'yearly', atStart: true });
    expect(r.balance).toBeCloseTo(3641, 9);
  });

  it('continuous compounding: P e^(rt)', () => {
    const r = compound({ ...base, compounding: 'continuous' });
    expect(r.balance).toBeCloseTo(10000 * Math.exp(0.5), 6);
  });

  it('zero rate just sums deposits', () => {
    const r = compound({ ...base, rate: 0, contribution: 100 });
    expect(r.balance).toBe(10000 + 100 * 120);
    expect(r.totalInterest).toBe(0);
  });

  it('effective annual rate of 12 % monthly is 12.6825 %', () => {
    expect(effectiveAnnual(0.12, 'monthly')).toBeCloseTo(0.126825, 6);
  });

  it('partial years produce a final short row', () => {
    const r = compound({ ...base, years: 1.5 });
    expect(r.rows.map((x) => x.year)).toEqual([1, 2]);
  });

  it('validates junk', () => {
    expect(validate({ ...base, principal: NaN })).toMatch(/number/);
    expect(validate({ ...base, years: 0 })).toMatch(/Years/);
    expect(validate({ ...base, years: 1000 })).toMatch(/Years/);
    expect(validate({ ...base, contribution: -5 })).toMatch(/negative/);
    expect(validate({ ...base, rate: -1 })).toMatch(/rate/);
    expect(validate(base)).toBeNull();
  });

  it('very large inputs stay finite', () => {
    const r = compound({ ...base, principal: 1e12, rate: 0.5, years: 100, compounding: 'daily' });
    expect(Number.isFinite(r.balance)).toBe(true);
  });
  it('part periods grow without an extra contribution', () => {
    const base = { principal: 1000, rate: 0.1, compounding: 'yearly' as const, contribution: 0, contribFreq: 'yearly' as const, atStart: false };
    expect(compound({ ...base, years: 0.5 }).balance).toBeCloseTo(1048.81, 2);
    expect(compound({ ...base, years: 1.5 }).balance).toBeCloseTo(1153.69, 2);
    expect(compound({ ...base, years: 2.4, compounding: 'monthly', contribFreq: 'monthly' }).balance).toBeCloseTo(1000 * (1 + 0.1 / 12) ** 28.8, 6);
    expect(compound({ ...base, years: 1.5 }).rows.map((r) => r.year)).toEqual([1, 2]);
  });
});
