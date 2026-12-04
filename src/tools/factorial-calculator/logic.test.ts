import { describe, expect, it } from 'vitest';
import { factorial, doubleFactorial, compute, trailingZeros, validate, sci } from './logic';

describe('factorial', () => {
  it('known answers', () => {
    expect(factorial(0)).toBe(1n);
    expect(factorial(1)).toBe(1n);
    expect(factorial(5)).toBe(120n);
    expect(factorial(20)).toBe(2432902008176640000n);
    expect(factorial(25)).toBe(15511210043330985984000000n);
  });
  it('binary splitting matches a plain loop', () => {
    let r = 1n;
    for (let i = 2n; i <= 300n; i++) r *= i;
    expect(factorial(300)).toBe(r);
  });
  it('double factorial', () => {
    expect(doubleFactorial(0)).toBe(1n);
    expect(doubleFactorial(1)).toBe(1n);
    expect(doubleFactorial(5)).toBe(15n);
    expect(doubleFactorial(6)).toBe(48n);
    expect(doubleFactorial(9)).toBe(945n);
    expect(doubleFactorial(10)).toBe(3840n);
  });
  it('10000! has 35660 digits and 2499 trailing zeros', () => {
    const r = compute(10000);
    expect(r.length).toBe(35660);
    expect(r.zeros).toBe(2499);
    expect(trailingZeros(10000)).toBe(2499);
    expect(r.exp).toBe(35659);
    expect(r.mant).toBeCloseTo(2.846259681, 8);
  });
  it('scientific form rounds up across a power of ten', () => {
    expect(sci('99999999999999')).toEqual({ mant: 1, exp: 14 });
    expect(sci('7')).toEqual({ mant: 7, exp: 0 });
  });
  it('validates', () => {
    expect(validate(NaN)).toMatch(/whole/);
    expect(validate(-1)).toMatch(/0 or more/);
    expect(validate(2.5)).toMatch(/0 or more/);
    expect(validate(10001)).toMatch(/10,000/);
    expect(validate(10000)).toBeNull();
  });
});
