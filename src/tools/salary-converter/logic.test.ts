import { describe, expect, it } from 'vitest';
import { convertAll, hoursIn, validateBasis, type Basis } from './logic';

const b: Basis = { hoursPerDay: 8, daysPerWeek: 5, weeksPerYear: 52 };

describe('salary converter', () => {
  it('a full-time year is 2,080 hours', () => {
    expect(hoursIn(b)).toEqual({ hourly: 1, daily: 8, weekly: 40, monthly: 2080 / 12, yearly: 2080 });
  });

  it('25/hour = 52,000/year = 4,333.33/month = 1,000/week = 200/day', () => {
    const r = convertAll(25, 'hourly', b);
    expect(r.yearly).toBe(52000);
    expect(r.monthly).toBeCloseTo(4333.3333, 4);
    expect(r.weekly).toBe(1000);
    expect(r.daily).toBe(200);
  });

  it('monthly 10,000,000 → yearly 120,000,000 and back', () => {
    const r = convertAll(10_000_000, 'monthly', b);
    expect(r.yearly).toBeCloseTo(120_000_000, 6);
    expect(r.monthly).toBe(10_000_000);
    expect(convertAll(r.hourly, 'hourly', b).monthly).toBeCloseTo(10_000_000, 4);
  });

  it('unpaid weeks lower the yearly figure for the same hourly rate', () => {
    expect(convertAll(10, 'hourly', { ...b, weeksPerYear: 48 }).yearly).toBe(19200);
  });

  it('zero and huge amounts', () => {
    expect(convertAll(0, 'yearly', b).hourly).toBe(0);
    expect(Number.isFinite(convertAll(1e15, 'yearly', b).hourly)).toBe(true);
  });

  it('validates the basis', () => {
    expect(validateBasis(b)).toBeNull();
    expect(validateBasis({ ...b, hoursPerDay: 0 })).toMatch(/Hours/);
    expect(validateBasis({ ...b, hoursPerDay: 25 })).toMatch(/Hours/);
    expect(validateBasis({ ...b, daysPerWeek: 8 })).toMatch(/Days/);
    expect(validateBasis({ ...b, weeksPerYear: NaN })).toMatch(/numbers/);
    expect(validateBasis({ ...b, weeksPerYear: 60 })).toMatch(/Weeks/);
  });
});
