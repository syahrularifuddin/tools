import { describe, expect, it } from 'vitest';
import { inflate, realReturn, validate, type Input } from './logic';

const base: Input = { mode: 'future', amount: 100000, inflation: 0.03, years: 10 };

describe('inflation', () => {
  it('future cost: 100,000 at 3 % for 10 years = 134,391.64', () => {
    const r = inflate(base);
    expect(r.value).toBeCloseTo(100000 * 1.03 ** 10, 6);
    expect(r.value.toFixed(2)).toBe('134391.64');
    expect(r.cumulative).toBeCloseTo(0.343916, 6);
  });

  it('purchasing power: 100,000 in 10 years at 3 % = 74,409.39 today', () => {
    const r = inflate({ ...base, mode: 'present' });
    expect(r.value.toFixed(2)).toBe('74409.39');
    expect(r.powerLost).toBeCloseTo(1 - 1 / 1.03 ** 10, 12);
  });

  it('round trip: future then present returns the amount', () => {
    const f = inflate({ ...base, amount: 1234.56, years: 7.5 }).value;
    expect(inflate({ ...base, mode: 'present', amount: f, years: 7.5 }).value).toBeCloseTo(1234.56, 9);
  });

  it('zero years or zero inflation changes nothing', () => {
    expect(inflate({ ...base, years: 0 }).value).toBe(100000);
    expect(inflate({ ...base, inflation: 0 }).powerLost).toBe(0);
  });

  it('deflation lowers future cost', () => {
    expect(inflate({ ...base, inflation: -0.02, years: 1 }).value).toBeCloseTo(98000, 6);
  });

  it('Fisher real return: 8 % nominal, 3 % inflation = 4.854 %', () => {
    expect(realReturn(0.08, 0.03)).toBeCloseTo(0.0485437, 7);
    expect(realReturn(0.03, 0.03)).toBe(0);
  });

  it('validates junk and extremes', () => {
    expect(validate({ ...base, amount: NaN })).toMatch(/number/);
    expect(validate({ ...base, amount: -1 })).toMatch(/negative/);
    expect(validate({ ...base, inflation: -1 })).toMatch(/100/);
    expect(validate({ ...base, years: -1 })).toMatch(/Years/);
    expect(validate({ ...base, years: 201 })).toMatch(/Years/);
    expect(validate({ ...base, amount: 1e300, inflation: 50, years: 200 })).toMatch(/large/);
    expect(validate(base)).toBeNull();
  });
});
