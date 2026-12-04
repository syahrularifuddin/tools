import { describe, expect, it } from 'vitest';
import { roi, validate, type Input } from './logic';

const base: Input = { invested: 1000, returned: 1500, years: 2 };

describe('roi', () => {
  it('1000 → 1500 is +50 %, annualised over 2 years √1.5 − 1 = 22.47 %', () => {
    const r = roi(base);
    expect(r.roi).toBeCloseTo(0.5, 12);
    expect(r.gain).toBe(500);
    expect(r.annualised).toBeCloseTo(0.224744871, 8);
  });

  it('annualised rate compounds back to the total ROI', () => {
    const r = roi({ invested: 2500, returned: 4100, years: 3.5 });
    expect((1 + r.annualised!) ** 3.5).toBeCloseTo(4100 / 2500, 10);
  });

  it('a loss', () => {
    const r = roi({ invested: 1000, returned: 800, years: 1 });
    expect(r.roi).toBeCloseTo(-0.2, 12);
    expect(r.annualised).toBeCloseTo(-0.2, 12);
  });

  it('total loss is −100 %', () => {
    const r = roi({ invested: 1000, returned: 0, years: 4 });
    expect(r.roi).toBe(-1);
    expect(r.annualised).toBe(-1);
  });

  it('losing more than invested has no annualised return', () => {
    const r = roi({ invested: 1000, returned: -500, years: 2 });
    expect(r.roi).toBeCloseTo(-1.5, 12);
    expect(r.annualised).toBeNull();
  });

  it('no holding period gives no annualised return', () => {
    expect(roi({ ...base, years: null }).annualised).toBeNull();
  });

  it('short holding periods annualise upward: +1 % in a month ≈ 12.68 % a year', () => {
    expect(roi({ invested: 100, returned: 101, years: 1 / 12 }).annualised).toBeCloseTo(1.01 ** 12 - 1, 10);
  });

  it('validates junk and extremes', () => {
    expect(validate({ ...base, invested: 0 })).toMatch(/above zero/);
    expect(validate({ ...base, invested: -5 })).toMatch(/above zero/);
    expect(validate({ ...base, returned: NaN })).toMatch(/numbers/);
    expect(validate({ ...base, years: 0 })).toMatch(/holding period/);
    expect(validate({ ...base, years: NaN })).toMatch(/holding period/);
    expect(validate({ ...base, invested: 1e-320, returned: 1e300 })).toMatch(/too far apart/);
    expect(validate({ ...base, years: null })).toBeNull();
    expect(validate(base)).toBeNull();
  });

  it('huge gain over a tiny period does not leak Infinity', () => {
    const r = roi({ invested: 1, returned: 1e15, years: 0.001 });
    expect(r.annualised).toBeNull();
  });
});
