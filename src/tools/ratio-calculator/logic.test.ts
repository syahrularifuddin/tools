import { describe, expect, it } from 'vitest';
import { simplify, asFraction, scale, validate } from './logic';

describe('ratio', () => {
  it('simplifies whole numbers', () => {
    expect(simplify([1920, 1080])).toEqual([16n, 9n]);
    expect(simplify([15, 25])).toEqual([3n, 5n]);
    expect(simplify([6, 9, 12])).toEqual([2n, 3n, 4n]);
    expect(simplify([7, 13])).toEqual([7n, 13n]);
  });
  it('scales decimals to integers', () => {
    expect(simplify([1.5, 2.25])).toEqual([2n, 3n]);
    expect(simplify([0.1, 0.2, 0.3])).toEqual([1n, 2n, 3n]);
    expect(simplify([0.5, 3])).toEqual([1n, 6n]);
  });
  it('zero terms', () => {
    expect(simplify([0, 5])).toEqual([0n, 1n]);
  });
  it('fraction and scaling', () => {
    expect(asFraction(3, 4)).toEqual({ n: 3n, d: 4n });
    expect(asFraction(1.5, 4.5)).toEqual({ n: 1n, d: 3n });
    expect(scale(16, 9, 1920)).toBe(1080);
    expect(scale(3, 7, 0.3)).toBe(0.7);
  });
  it('validates', () => {
    expect(validate([NaN, 2])).toMatch(/number/);
    expect(validate([-1, 2])).toMatch(/negative/);
    expect(validate([0, 0])).toMatch(/above zero/);
    expect(validate([1e20, 1])).toMatch(/between/);
    expect(validate([2, 3])).toBeNull();
  });
});
