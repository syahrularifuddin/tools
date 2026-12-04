import { describe, expect, it } from 'vitest';
import { breakEven, validate, chartPoints } from './logic';

describe('break-even', () => {
  it('fixed 10M, price 50k, variable 30k → 500 units, 25M revenue', () => {
    const r = breakEven({ fixed: 10_000_000, price: 50_000, variable: 30_000, target: 0 });
    expect(r.cm).toBe(20_000);
    expect(r.cmRatio).toBe(0.4);
    expect(r.units).toBe(500);
    expect(r.revenue).toBe(25_000_000);
  });
  it('rounds fractional units up', () => {
    const r = breakEven({ fixed: 1000, price: 7, variable: 4, target: 0 });
    expect(r.exact).toBeCloseTo(333.333, 3);
    expect(r.units).toBe(334);
  });
  it('float noise does not add a unit', () => {
    // 0.3 / 0.1 = 2.9999999999999996 in floats
    expect(breakEven({ fixed: 0.3, price: 0.2, variable: 0.1, target: 0 }).units).toBe(3);
  });
  it('target profit adds to fixed costs', () => {
    expect(breakEven({ fixed: 1000, price: 7, variable: 4, target: 2000 }).units).toBe(1000);
  });
  it('zero fixed costs → break even at zero units', () => {
    expect(breakEven({ fixed: 0, price: 10, variable: 5, target: 0 }).units).toBe(0);
  });
  it('price not above variable cost has no break-even (no divide by zero)', () => {
    expect(validate({ fixed: 1000, price: 5, variable: 5, target: 0 })).toMatch(/higher/);
    expect(validate({ fixed: 1000, price: 4, variable: 5, target: 0 })).toMatch(/higher/);
    expect(validate({ fixed: NaN, price: 4, variable: 1, target: 0 })).toMatch(/fixed/);
    expect(validate({ fixed: -1, price: 4, variable: 1, target: 0 })).toMatch(/fixed/);
    expect(validate({ fixed: 1, price: 4, variable: 1, target: 0 })).toBeNull();
  });
  it('chart lines cross at the break-even point', () => {
    const p = chartPoints({ fixed: 1000, price: 10, variable: 5, target: 0 }, 400, 2);
    expect(p.xs).toEqual([0, 200, 400]);
    expect(p.revenue[1]).toBe(p.cost[1]); // 2000 = 1000 + 200 × 5
  });
});
