import { describe, expect, it } from 'vitest';
import { percent } from './logic';

const v = (r: ReturnType<typeof percent>) => ('value' in r ? r.value : r.error);

describe('percentages', () => {
  it('X% of Y', () => {
    expect(v(percent('of', 15, 200))).toBe(30);
    expect(v(percent('of', 12.5, 80))).toBe(10);
    expect(v(percent('of', 10, 0.3))).toBe(0.03);
    expect(v(percent('of', -20, 50))).toBe(-10);
  });
  it('X is what % of Y', () => {
    expect(v(percent('what', 30, 200))).toBe(15);
    expect(v(percent('what', 1, 3))).toBeCloseTo(33.3333333333333, 12);
    expect(v(percent('what', 5, 0))).toMatch(/zero/);
  });
  it('% change', () => {
    expect(v(percent('change', 80, 100))).toBe(25);
    expect(v(percent('change', 100, 80))).toBe(-20);
    expect(v(percent('change', -50, -25))).toBe(50);
    expect(v(percent('change', 0, 5))).toMatch(/zero/);
  });
  it('% difference is symmetric', () => {
    expect(v(percent('diff', 80, 100))).toBeCloseTo(22.2222222222222, 12);
    expect(v(percent('diff', 100, 80))).toBe(v(percent('diff', 80, 100)));
    expect(v(percent('diff', 5, -5))).toMatch(/zero/);
  });
  it('junk and huge', () => {
    expect(v(percent('of', NaN, 1))).toMatch(/Enter/);
    expect(v(percent('of', 1e308, 1e308))).toMatch(/large/);
  });
});
