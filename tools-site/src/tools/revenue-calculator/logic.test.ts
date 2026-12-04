import { describe, expect, it } from 'vitest';
import { project, validate, compoundRate } from './logic';

describe('revenue projection', () => {
  it('10M growing 10% a month for 3 months: 10M, 11M, 12.1M; total 33.1M', () => {
    const r = project({ start: 10_000_000, growth: 10, periods: 3, digits: 0 });
    expect(r.rows.map((x) => x.revenue)).toEqual([10_000_000, 11_000_000, 12_100_000]);
    expect(r.rows.map((x) => x.change)).toEqual([0, 1_000_000, 1_100_000]);
    expect(r.total).toBe(33_100_000);
    expect(r.multiple).toBeCloseTo(1.21, 12);
  });
  it('total equals the sum of the rounded periods', () => {
    const r = project({ start: 100, growth: 3.3, periods: 12, digits: 2 });
    const sum = r.rows.reduce((a, x) => a + Math.round(x.revenue * 100), 0) / 100;
    expect(r.total).toBe(sum);
    expect(r.rows[1].revenue).toBe(103.3);
    expect(r.rows[2].revenue).toBe(106.71); // 100 × 1.033² = 106.7089
  });
  it('zero growth is flat; −100% drops to zero', () => {
    expect(project({ start: 500, growth: 0, periods: 4, digits: 0 }).total).toBe(2000);
    expect(project({ start: 500, growth: -100, periods: 3, digits: 0 }).rows.map((x) => x.revenue)).toEqual([500, 0, 0]);
  });
  it('zero start revenue gives zeros and no divide-by-zero multiple', () => {
    const r = project({ start: 0, growth: 10, periods: 2, digits: 0 });
    expect(r.total).toBe(0);
    expect(r.multiple).toBe(0);
  });
  it('validation', () => {
    expect(validate({ start: NaN, growth: 1, periods: 1, digits: 0 })).toMatch(/starting/);
    expect(validate({ start: 1, growth: -101, periods: 1, digits: 0 })).toMatch(/growth/);
    expect(validate({ start: 1, growth: 1, periods: 0, digits: 0 })).toMatch(/periods/);
    expect(validate({ start: 1, growth: 1, periods: 1.5, digits: 0 })).toMatch(/periods/);
    expect(validate({ start: 1e12, growth: 100, periods: 60, digits: 0 })).toMatch(/quadrillion/);
    expect(validate({ start: 1, growth: 1, periods: 12, digits: 0 })).toBeNull();
  });
  it('monthly 2% compounds to 26.82% a year', () => {
    expect(compoundRate(0.02, 12)).toBeCloseTo(0.268242, 6);
  });
});
