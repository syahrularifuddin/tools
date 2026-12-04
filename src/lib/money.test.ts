import { describe, expect, it } from 'vitest';
import { fromMinor, roundTo, toMinor } from './money';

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
