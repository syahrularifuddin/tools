import { describe, expect, it } from 'vitest';
import { simpleInterest, toYears, validate, type Input } from './logic';

const base: Input = { principal: 10000, rate: 0.05, time: 3, unit: 'years', dayBasis: 365 };

describe('simple interest', () => {
  it('textbook: 10,000 at 5 % for 3 years earns 1,500', () => {
    const r = simpleInterest(base);
    expect(r.interest).toBeCloseTo(1500, 9);
    expect(r.total).toBeCloseTo(11500, 9);
    expect(r.perYear).toBeCloseTo(500, 9);
  });

  it('months: 18 months equals 1.5 years', () => {
    expect(simpleInterest({ ...base, time: 18, unit: 'months' }).interest).toBeCloseTo(750, 9);
  });

  it('days: Actual/365 vs Actual/360 (90 days on 1,000,000 at 6 %)', () => {
    const p = { ...base, principal: 1_000_000, rate: 0.06, time: 90, unit: 'days' as const };
    expect(simpleInterest(p).interest).toBeCloseTo(1_000_000 * 0.06 * 90 / 365, 6); // 14,794.52
    expect(simpleInterest({ ...p, dayBasis: 360 }).interest).toBeCloseTo(15000, 6);
  });

  it('zero term or zero rate earns nothing', () => {
    expect(simpleInterest({ ...base, time: 0 }).interest).toBe(0);
    expect(simpleInterest({ ...base, rate: 0 }).total).toBe(10000);
  });

  it('toYears', () => {
    expect(toYears(6, 'months', 365)).toBe(0.5);
    expect(toYears(730, 'days', 365)).toBe(2);
  });

  it('validates junk, negatives and huge terms', () => {
    expect(validate({ ...base, principal: NaN })).toMatch(/number/);
    expect(validate({ ...base, principal: -1 })).toMatch(/principal/);
    expect(validate({ ...base, rate: -0.01 })).toMatch(/rate/);
    expect(validate({ ...base, time: -1 })).toMatch(/term/);
    expect(validate({ ...base, time: 5000 })).toMatch(/1000/);
    expect(validate({ ...base, principal: 1e308 })).toMatch(/large/);
    expect(validate(base)).toBeNull();
  });

  it('very large principal stays finite', () => {
    const r = simpleInterest({ ...base, principal: 1e15, rate: 0.5, time: 100 });
    expect(Number.isFinite(r.total)).toBe(true);
  });
});
