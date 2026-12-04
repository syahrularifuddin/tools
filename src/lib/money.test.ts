import { describe, expect, it, vi } from 'vitest';
import { fmtMoney, fromMinor, roundTo, toMinor } from './money';

vi.mock('./storage', () => ({ getSettings: () => ({ currency: 'USD', currencySymbol: 'US$', locale: 'en-US' }) }));

describe('money rounding', () => {
  it('rounds half away from zero without drift', () => {
    expect(roundTo(1.005)).toBe(1.01);
    expect(roundTo(-2.675)).toBe(-2.68);
  });
  it('stays finite for huge and tiny values', () => {
    expect(roundTo(1e21)).toBe(1e21);
    expect(roundTo(1.27e36)).toBe(1.27e36);
    expect(roundTo(5e-7)).toBe(0);
    expect(toMinor(5e-7)).toBe(0);
    expect(toMinor(1e21)).toBe(1e23);
    expect(fromMinor(12345)).toBe(123.45);
  });
});

describe('fmtMoney', () => {
  it('drops the minus sign when a custom-symbol amount rounds to zero', () => {
    vi.stubGlobal('window', {});
    expect(fmtMoney(-0.001)).toBe('US$0.00');
    expect(fmtMoney(-1.5)).toBe('-US$1.50');
    vi.unstubAllGlobals();
  });
});
