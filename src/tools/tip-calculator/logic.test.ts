import { describe, expect, it } from 'vitest';
import { tip, validate, type Input } from './logic';

const base: Input = { bill: 100, tipPct: 15, people: 3, roundStep: 0, digits: 2 };

describe('tip', () => {
  it('15 % of 100 split three ways: 115 → 38.34 + 38.33 + 38.33', () => {
    const r = tip(base);
    expect(r.tip).toBe(15);
    expect(r.total).toBe(115);
    expect(r.shares).toEqual([38.34, 38.33, 38.33]);
    expect(r.high).toBe(38.34);
    expect(r.low).toBe(38.33);
    expect(r.highCount).toBe(1);
    expect(r.shares.reduce((a, b) => a + Math.round(b * 100), 0)).toBe(11500);
  });

  it('rupiah: 250,000 + 10 % among 4', () => {
    const r = tip({ ...base, bill: 250000, tipPct: 10, people: 4, digits: 0 });
    expect(r.total).toBe(275000);
    expect(r.shares).toEqual([68750, 68750, 68750, 68750]);
    expect(r.highCount).toBe(4);
  });

  it('round each share up to a step', () => {
    const r = tip({ ...base, bill: 250000, tipPct: 10, people: 3, roundStep: 5000, digits: 0 });
    // 275000 / 3 = 91,666.67 → 91,667 → up to 95,000
    expect(r.rounded).toEqual({ each: 95000, collected: 285000, tip: 35000, tipPct: 0.14 });
  });

  it('rounding never lowers a share already on the step', () => {
    const r = tip({ ...base, bill: 90, tipPct: 0, people: 3, roundStep: 1 });
    expect(r.rounded?.each).toBe(30);
  });

  it('half-cent tips round half up without float noise', () => {
    expect(tip({ ...base, bill: 10.1, tipPct: 15, people: 1 }).tip).toBe(1.52); // 1.515
    expect(tip({ ...base, bill: 0.1, tipPct: 20, people: 1 }).total).toBe(0.12);
  });

  it('zero bill and one person', () => {
    expect(tip({ ...base, bill: 0, people: 1 })).toMatchObject({ tip: 0, total: 0, shares: [0] });
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, bill: NaN })).toMatch(/number/);
    expect(validate({ ...base, bill: -1 })).toMatch(/negative/);
    expect(validate({ ...base, people: 0 })).toMatch(/People/);
    expect(validate({ ...base, people: 2.5 })).toMatch(/People/);
    expect(validate({ ...base, people: 5000 })).toMatch(/People/);
    expect(validate({ ...base, bill: 1e20 })).toMatch(/large/);
  });
});
