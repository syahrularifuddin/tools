import { describe, expect, it } from 'vitest';
import { applyDiscounts, validate } from './logic';

describe('discounts', () => {
  it('20 % then 10 % is 28 % off, not 30 %', () => {
    const r = applyDiscounts(200000, [{ kind: 'pct', value: 20 }, { kind: 'pct', value: 10 }], 0);
    expect(r.final).toBe(144000); // 200000 × 0.8 × 0.9
    expect(r.saved).toBe(56000);
    expect(r.effective).toBeCloseTo(0.28, 12);
    expect(r.steps.map((s) => s.off)).toEqual([40000, 16000]);
  });

  it('order of percentages does not matter, amounts and percentages do', () => {
    const a = applyDiscounts(100, [{ kind: 'pct', value: 10 }, { kind: 'amount', value: 10 }], 2);
    const b = applyDiscounts(100, [{ kind: 'amount', value: 10 }, { kind: 'pct', value: 10 }], 2);
    expect(a.final).toBe(80);
    expect(b.final).toBe(81);
  });

  it('rounds each step to minor units without float noise', () => {
    const r = applyDiscounts(19.99, [{ kind: 'pct', value: 15 }], 2);
    expect(r.steps[0].off).toBe(3); // 2.9985 → 3.00
    expect(r.final).toBe(16.99);
    expect(applyDiscounts(0.3, [{ kind: 'pct', value: 50 }], 2).final).toBe(0.15);
    expect(applyDiscounts(10.05, [{ kind: 'pct', value: 10 }], 2).steps[0].off).toBe(1.01); // 1.005 rounds half up
  });

  it('amount off cannot push the price below zero', () => {
    const r = applyDiscounts(50, [{ kind: 'amount', value: 80 }, { kind: 'pct', value: 10 }], 2);
    expect(r.final).toBe(0);
    expect(r.saved).toBe(50);
    expect(r.effective).toBe(1);
  });

  it('zero price and no discounts', () => {
    expect(applyDiscounts(0, [{ kind: 'pct', value: 20 }], 2)).toMatchObject({ final: 0, saved: 0, effective: 0 });
    expect(applyDiscounts(123, [], 2)).toMatchObject({ final: 123, saved: 0, effective: 0 });
  });

  it('huge prices stay exact', () => {
    const r = applyDiscounts(1e12, [{ kind: 'pct', value: 33 }], 2);
    expect(r.final).toBe(670000000000);
  });

  it('validates', () => {
    expect(validate(100, [{ kind: 'pct', value: 10 }])).toBeNull();
    expect(validate(NaN, [])).toMatch(/price/);
    expect(validate(-1, [])).toMatch(/negative/);
    expect(validate(1e20, [])).toMatch(/large/);
    expect(validate(100, [{ kind: 'pct', value: 120 }])).toMatch(/100/);
    expect(validate(100, [{ kind: 'amount', value: -1 }])).toMatch(/negative/);
    expect(validate(100, [{ kind: 'amount', value: NaN }])).toMatch(/number/);
  });
});
