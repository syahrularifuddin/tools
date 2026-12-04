import { describe, expect, it } from 'vitest';
import { depositNeeded, duration, timeToGoal, validateCommon, validateDeposit, validateMonths, type Common } from './logic';

const c: Common = { target: 100000, start: 10000, rate: 0.05 };

describe('time to goal', () => {
  it('matches the closed form n = ln((T + D/i)/(B + D/i)) / ln(1 + i), rounded up', () => {
    const i = 0.05 / 12, D = 1000;
    const n = Math.log((100000 + D / i) / (10000 + D / i)) / Math.log1p(i); // 73.95
    const r = timeToGoal(c, D);
    expect(r.months).toBe(Math.ceil(n));
    expect(r.months).toBe(74);
    expect(r.balance).toBeGreaterThanOrEqual(100000);
    expect(r.deposits).toBe(74000);
    expect(r.interest).toBeCloseTo(r.balance - 10000 - 74000, 9);
  });

  it('zero rate: exact hit is not missed by float drift', () => {
    expect(timeToGoal({ target: 1000, start: 0, rate: 0 }, 100).months).toBe(10);
    expect(timeToGoal({ target: 0.3, start: 0, rate: 0 }, 0.1).months).toBe(3);
  });

  it('already there', () => {
    expect(timeToGoal({ ...c, start: 200000 }, 0).months).toBe(0);
  });

  it('never: no deposit and no growth', () => {
    expect(timeToGoal({ ...c, rate: 0 }, 0)).toMatchObject({ months: null, reason: 'never' });
    expect(timeToGoal({ ...c, start: 0 }, 0)).toMatchObject({ months: null, reason: 'never' });
  });

  it('too long: grows, but not within 100 years', () => {
    expect(timeToGoal({ target: 1e9, start: 0, rate: 0 }, 1)).toMatchObject({ months: null, reason: 'too-long' });
  });

  it('interest alone gets there', () => {
    // 10,000 → 20,000 at 6 %/12: ln 2 / ln 1.005 = 138.98 → 139 months
    expect(timeToGoal({ target: 20000, start: 10000, rate: 0.06 }, 0).months).toBe(139);
  });
});

describe('deposit needed', () => {
  it('sinking fund: 10,000 in 12 months at 6 % = 810.66 a month', () => {
    const r = depositNeeded({ target: 10000, start: 0, rate: 0.06 }, 12);
    expect(r.deposit).toBeCloseTo(810.66, 2);
    expect(r.interest).toBeCloseTo(10000 - 12 * r.deposit, 9);
  });

  it('round trip with timeToGoal hits the target in the same month', () => {
    const d = depositNeeded(c, 60).deposit;
    expect(timeToGoal(c, d).months).toBe(60);
  });

  it('zero rate divides the gap evenly', () => {
    expect(depositNeeded({ target: 1200, start: 0, rate: 0 }, 12).deposit).toBe(100);
  });

  it('starting balance already grows past the goal', () => {
    const r = depositNeeded({ target: 1000, start: 990, rate: 0.12 }, 12);
    expect(r.deposit).toBe(0);
    expect(r.balance).toBeCloseTo(990 * 1.01 ** 12, 9);
  });
});

describe('validation and formatting', () => {
  it('rejects junk', () => {
    expect(validateCommon({ ...c, target: NaN })).toMatch(/number/);
    expect(validateCommon({ ...c, target: 0 })).toMatch(/goal/);
    expect(validateCommon({ ...c, start: -1 })).toMatch(/negative/);
    expect(validateCommon({ ...c, rate: -0.01 })).toMatch(/return/);
    expect(validateCommon({ ...c, target: 1e306, rate: 1 })).toMatch(/large/);
    expect(validateCommon(c)).toBeNull();
    expect(validateDeposit(-5)).toMatch(/negative/);
    expect(validateDeposit(NaN)).toMatch(/number/);
    expect(validateMonths(0)).toMatch(/1 to/);
    expect(validateMonths(2.5)).toMatch(/whole/);
    expect(validateMonths(5000)).toMatch(/1200/);
    expect(validateMonths(12)).toBeNull();
  });

  it('duration', () => {
    expect(duration(74)).toBe('6 years 2 months');
    expect(duration(12)).toBe('1 year');
    expect(duration(1)).toBe('1 month');
    expect(duration(13)).toBe('1 year 1 month');
  });
});
