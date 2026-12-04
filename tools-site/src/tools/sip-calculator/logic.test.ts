import { describe, expect, it } from 'vitest';
import { sip, validate, type Input } from './logic';

const base: Input = { monthly: 5000, rate: 0.12, years: 10, stepUp: 0 };

/** Closed-form annuity-due future value: P × ((1+i)^n − 1)/i × (1+i). */
const annuityDue = (p: number, i: number, n: number) => (i === 0 ? p * n : p * ((1 + i) ** n - 1) / i * (1 + i));

describe('sip', () => {
  it('5,000/month at 12 % for 10 years ≈ 1,161,695 (closed form)', () => {
    const r = sip(base);
    expect(r.value).toBeCloseTo(annuityDue(5000, 0.01, 120), 4);
    expect(Math.round(r.value)).toBe(1161695);
    expect(r.invested).toBe(600000);
    expect(r.returns).toBeCloseTo(r.value - 600000, 9);
    expect(r.rows).toHaveLength(10);
    expect(r.rows.at(-1)!.value).toBe(r.value);
  });

  it('step-up matches a year-by-year closed-form sum', () => {
    const i = 0.12 / 12, s = 0.1, N = 5;
    let expected = 0;
    for (let k = 0; k < N; k++) expected += annuityDue(1000 * (1 + s) ** k, i, 12) * (1 + i) ** (12 * (N - 1 - k));
    const r = sip({ monthly: 1000, rate: 0.12, years: N, stepUp: s });
    expect(r.value).toBeCloseTo(expected, 6);
    expect(r.invested).toBeCloseTo(12000 * (1.1 ** 5 - 1) / 0.1, 6);
    expect(r.rows[1].monthly).toBeCloseTo(1100, 9);
  });

  it('zero return just sums the instalments', () => {
    const r = sip({ ...base, rate: 0 });
    expect(r.value).toBe(600000);
    expect(r.returns).toBe(0);
  });

  it('partial final year gets its own row', () => {
    const r = sip({ ...base, years: 1.5 });
    expect(r.rows.map((x) => x.year)).toEqual([1, 2]);
    expect(r.rows[1].invested).toBe(30000);
  });

  it('zero monthly amount gives zero', () => {
    expect(sip({ ...base, monthly: 0 }).value).toBe(0);
  });

  it('validates junk, negatives and range', () => {
    expect(validate({ ...base, monthly: NaN })).toMatch(/number/);
    expect(validate({ ...base, monthly: -1 })).toMatch(/negative/);
    expect(validate({ ...base, rate: -1 })).toMatch(/100/);
    expect(validate({ ...base, stepUp: -0.1 })).toMatch(/step-up/);
    expect(validate({ ...base, years: 0 })).toMatch(/Years/);
    expect(validate({ ...base, years: 51 })).toMatch(/Years/);
    expect(validate({ ...base, monthly: 1e306, rate: 1, stepUp: 1, years: 50 })).toMatch(/large/);
    expect(validate(base)).toBeNull();
  });

  it('very large but valid inputs stay finite', () => {
    const r = sip({ monthly: 1e12, rate: 0.3, years: 50, stepUp: 0.2 });
    expect(Number.isFinite(r.value)).toBe(true);
  });
});
