import { describe, expect, it } from 'vitest';
import { splitBill, splitWeighted, validate, type Input } from './logic';

const base: Input = { items: [450000], servicePct: 5, taxPct: 10, taxOnService: true, tip: 0, weights: [1, 1, 1], digits: 0 };
const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('split bill', () => {
  it('Indonesian restaurant bill: 5 % service, then 10 % tax on subtotal + service', () => {
    const r = splitBill(base);
    expect(r.service).toBe(22500);
    expect(r.tax).toBe(47250); // 10 % of 472,500
    expect(r.total).toBe(519750);
    expect(r.shares).toEqual([173250, 173250, 173250]);
    expect(r.leftover).toBe(0);
  });

  it('tax on the subtotal only', () => {
    expect(splitBill({ ...base, taxOnService: false }).tax).toBe(45000);
  });

  it('items are summed and a flat tip is added', () => {
    const r = splitBill({ ...base, items: [150000, 85000, 42500], servicePct: 0, taxPct: 0, tip: 20000, weights: [1] });
    expect(r.subtotal).toBe(277500);
    expect(r.total).toBe(297500);
  });

  it('even split with a remainder: 110,000 / 3', () => {
    const r = splitBill({ ...base, items: [100000], servicePct: 0 });
    expect(r.shares).toEqual([36667, 36667, 36666]);
    expect(r.leftover).toBe(2);
    expect(total(r.shares)).toBe(110000);
  });

  it('weighted split adds up exactly (largest remainder)', () => {
    // 2:1:1 of 1000 = 500, 250, 250
    expect(splitWeighted(1000, [2, 1, 1])).toEqual({ parts: [500, 250, 250], leftover: 0 });
    // A zero share pays nothing
    expect(splitWeighted(1000, [1, 0, 1]).parts).toEqual([500, 0, 500]);
    // 100 by 2:2:1:1 → 33.33, 33.33, 16.67, 16.67 → floors 33,33,16,16 (98), 2 leftovers to the .67s
    expect(splitWeighted(100, [2, 2, 1, 1])).toEqual({ parts: [33, 33, 17, 17], leftover: 2 });
    for (const w of [[1, 2, 3], [0.5, 1.5, 7], [3, 3, 3, 1], [1e-3, 1]]) {
      for (const t of [0, 1, 99, 1000003, 987654321987]) expect(total(splitWeighted(t, w).parts)).toBe(t);
    }
  });

  it('cents: 3 people, 10.00', () => {
    const r = splitBill({ ...base, items: [10], servicePct: 0, taxPct: 0, digits: 2 });
    expect(r.shares).toEqual([3.34, 3.33, 3.33]);
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, items: [] })).toMatch(/at least one/);
    expect(validate({ ...base, items: [NaN] })).toMatch(/number/);
    expect(validate({ ...base, items: [-5] })).toMatch(/negative/);
    expect(validate({ ...base, taxPct: 150 })).toMatch(/100/);
    expect(validate({ ...base, weights: [] })).toMatch(/people/);
    expect(validate({ ...base, weights: [0, 0] })).toMatch(/above zero/);
    expect(validate({ ...base, weights: [1, -1] })).toMatch(/zero or more/);
    expect(validate({ ...base, items: [1e14] })).toMatch(/large/);
  });
});
