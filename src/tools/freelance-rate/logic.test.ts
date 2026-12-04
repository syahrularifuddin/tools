import { describe, expect, it } from 'vitest';
import { freelanceRate, validate, type Input } from './logic';

const base: Input = { income: 180_000_000, costs: 24_000_000, tax: 0.1, hoursPerWeek: 40, weeksOff: 6, nonBillable: 0.3, hoursPerDay: 8 };

describe('freelance rate', () => {
  it('worked example: 180M net, 24M costs, 10 % tax, 28 billable h × 46 weeks', () => {
    const r = freelanceRate(base);
    expect(r.revenue).toBeCloseTo(224_000_000, 4); // 180M / 0.9 + 24M
    expect(r.taxAmount).toBeCloseTo(20_000_000, 4);
    expect(r.billablePerWeek).toBeCloseTo(28, 12);
    expect(r.billablePerYear).toBeCloseTo(1288, 9);
    expect(r.hourly).toBeCloseTo(224_000_000 / 1288, 6);
    expect(r.daily).toBeCloseTo((224_000_000 / 1288) * 8, 6);
  });

  it('round numbers: 100M, no tax or costs, 2,000 billable hours → 50,000 an hour', () => {
    const r = freelanceRate({ ...base, income: 100_000_000, costs: 0, tax: 0, nonBillable: 0, weeksOff: 2 });
    expect(r.hourly).toBe(50000);
    expect(r.daily).toBe(400000);
  });

  it('check: revenue minus costs minus tax gives back the income', () => {
    const r = freelanceRate(base);
    const profit = r.revenue - base.costs;
    expect(profit * (1 - base.tax)).toBeCloseTo(base.income, 4);
  });

  it('zero income still covers costs', () => {
    expect(freelanceRate({ ...base, income: 0, costs: 1288 }).hourly).toBeCloseTo(1, 12);
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, income: NaN })).toMatch(/number/);
    expect(validate({ ...base, costs: -1 })).toMatch(/negative/);
    expect(validate({ ...base, tax: 1 })).toMatch(/Tax/);
    expect(validate({ ...base, nonBillable: 1 })).toMatch(/Non-billable/);
    expect(validate({ ...base, hoursPerWeek: 0 })).toMatch(/Hours per week/);
    expect(validate({ ...base, weeksOff: 52 })).toMatch(/Weeks off/);
    expect(validate({ ...base, hoursPerDay: 30 })).toMatch(/day/);
  });
});
