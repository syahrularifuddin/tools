import { describe, expect, it } from 'vitest';
import { gcd, simplify, nearest, heightFor, widthFor, validateSides } from './logic';

describe('aspect ratio', () => {
  it('gcd', () => {
    expect(gcd(1920, 1080)).toBe(120);
    expect(gcd(7, 13)).toBe(1);
    expect(gcd(0, 5)).toBe(5);
    expect(gcd(-12, 18)).toBe(6);
  });
  it('simplify known answers', () => {
    expect(simplify(1920, 1080)).toEqual([16, 9]);
    expect(simplify(1280, 720)).toEqual([16, 9]);
    expect(simplify(1024, 768)).toEqual([4, 3]);
    expect(simplify(2560, 1080)).toEqual([64, 27]);
    expect(simplify(3440, 1440)).toEqual([43, 18]);
    expect(simplify(1080, 1920)).toEqual([9, 16]);
    expect(simplify(1366, 768)).toEqual([683, 384]);
    expect(simplify(500, 500)).toEqual([1, 1]);
    expect(simplify(1.85, 1)).toEqual([37, 20]);
    expect(simplify(0.1 + 0.2, 0.6)).toEqual([1, 2]);
  });
  it('nearest common ratio', () => {
    expect(nearest(1920, 1080)).toEqual({ label: '16:9', error: 0 });
    expect(nearest(1366, 768).label).toBe('16:9');
    expect(nearest(1366, 768).error).toBeCloseTo(1366 / 768 / (16 / 9) - 1, 12);
    expect(nearest(1080, 1920).label).toBe('9:16');
    expect(nearest(2560, 1080).label).toBe('21:9');
    expect(nearest(1440, 900).label).toBe('16:10');
    expect(nearest(1, 1).label).toBe('1:1');
    expect(nearest(1e6, 1).label).toBe('32:9');
  });
  it('scaling', () => {
    expect(heightFor(1280, 16, 9)).toBe(720);
    expect(widthFor(1080, 16, 9)).toBe(1920);
    expect(heightFor(1000, 4, 3)).toBeCloseTo(750, 10);
  });
  it('validation', () => {
    expect(validateSides(NaN, 1)).toBeTruthy();
    expect(validateSides(0, 1)).toBeTruthy();
    expect(validateSides(-5, 1)).toBeTruthy();
    expect(validateSides(1e12, 1)).toBeTruthy();
    expect(validateSides(16, 9)).toBeNull();
  });
});
