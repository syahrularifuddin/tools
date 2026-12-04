import { describe, it, expect } from 'vitest';
import { radiusValue, shorten, validate } from './logic';

describe('shorten', () => {
  it('follows the CSS 1–4 value rules', () => {
    expect(shorten(['1', '1', '1', '1'])).toEqual(['1']);
    expect(shorten(['1', '2', '1', '2'])).toEqual(['1', '2']);
    expect(shorten(['1', '2', '3', '2'])).toEqual(['1', '2', '3']);
    expect(shorten(['1', '2', '3', '4'])).toEqual(['1', '2', '3', '4']);
    expect(shorten(['1', '1', '1', '2'])).toEqual(['1', '1', '1', '2']);
  });
});

describe('radiusValue', () => {
  it('writes circular radii', () => {
    expect(radiusValue([24, 24, 24, 24], null, 'px')).toBe('24px');
    expect(radiusValue([0, 12.5, 0, 12.5], null, 'px')).toBe('0 12.5px');
    expect(radiusValue([50, 50, 50, 50], null, '%')).toBe('50%');
  });
  it('adds the slash only when a corner is elliptical', () => {
    expect(radiusValue([10, 20, 30, 40], [10, 20, 30, 40], 'px')).toBe('10px 20px 30px 40px');
    expect(radiusValue([30, 30, 30, 30], [10, 10, 10, 10], 'px')).toBe('30px / 10px');
    expect(radiusValue([60, 40, 60, 40], [40, 60, 40, 60], '%')).toBe('60% 40% / 40% 60%');
  });
});

describe('validate', () => {
  it('rejects bad values', () => {
    expect(validate([1, 2, 3, 4], null, 'px')).toBeNull();
    expect(validate([1, NaN, 3, 4], null, 'px')).toMatch(/every/);
    expect(validate([1, 2, 3, 4], [1, 2, -3, 4], 'px')).toMatch(/negative/);
    expect(validate([101, 0, 0, 0], null, '%')).toMatch(/100%/);
    expect(validate([20000, 0, 0, 0], null, 'px')).toMatch(/10,000/);
  });
});
