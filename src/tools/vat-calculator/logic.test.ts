import { describe, expect, it } from 'vitest';
import { vat, validate } from './logic';

describe('vat', () => {
  it('adds PPN 11 %: 1,000,000 → 110,000 tax, 1,110,000 gross', () => {
    expect(vat(1_000_000, 11, 'add', 0)).toEqual({ net: 1_000_000, tax: 110_000, gross: 1_110_000 });
  });

  it('removes PPN 11 % from 1,110,000', () => {
    expect(vat(1_110_000, 11, 'remove', 0)).toEqual({ net: 1_000_000, tax: 110_000, gross: 1_110_000 });
  });

  it('removing tax: net + tax always equals gross', () => {
    for (const g of [1, 99.99, 123.45, 1000.01, 5]) {
      const r = vat(g, 20, 'remove', 2);
      expect(Math.round((r.net + r.tax) * 100)).toBe(Math.round(g * 100));
    }
    // 100 incl. 20 % VAT: 83.33 net + 16.67 VAT (100 / 1.2 = 83.333…)
    expect(vat(100, 20, 'remove', 2)).toEqual({ net: 83.33, tax: 16.67, gross: 100 });
  });

  it('rounds half up in minor units, no float noise', () => {
    expect(vat(0.1, 5, 'add', 2).tax).toBe(0.01); // 0.005 → 0.01
    expect(vat(10.05, 10, 'add', 2)).toEqual({ net: 10.05, tax: 1.01, gross: 11.06 });
    expect(vat(19.99, 7, 'add', 2).gross).toBe(21.39); // tax 1.3993 → 1.40
  });

  it('zero and decimal rates', () => {
    expect(vat(500, 0, 'add', 2)).toEqual({ net: 500, tax: 0, gross: 500 });
    expect(vat(0, 12, 'remove', 0)).toEqual({ net: 0, tax: 0, gross: 0 });
    expect(vat(1000, 7.5, 'add', 2).tax).toBe(75);
  });

  it('huge amounts stay exact', () => {
    expect(vat(1e12, 12, 'add', 2).gross).toBe(1.12e12);
  });

  it('validates', () => {
    expect(validate(100, 11)).toBeNull();
    expect(validate(NaN, 11)).toMatch(/amount/);
    expect(validate(-1, 11)).toMatch(/negative/);
    expect(validate(1e20, 11)).toMatch(/large/);
    expect(validate(100, NaN)).toMatch(/rate/);
    expect(validate(100, -5)).toMatch(/between/);
  });
});
