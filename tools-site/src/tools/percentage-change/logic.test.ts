import { describe, expect, it } from 'vitest';
import { change, original } from './logic';

describe('percentage change', () => {
  it('increase and decrease', () => {
    expect(change(80, 100)).toEqual({ pct: 25, diff: 20 });
    expect(change(100, 80)).toEqual({ pct: -20, diff: -20 });
    expect(change(50, 50)).toEqual({ pct: 0, diff: 0 });
    expect(change(0.1, 0.3)).toEqual({ pct: 200, diff: 0.2 });
  });
  it('negative old value uses |old|', () => {
    expect(change(-10, -5)).toEqual({ pct: 50, diff: 5 });
  });
  it('errors', () => {
    expect(change(0, 10)).toHaveProperty('error');
    expect(change(NaN, 10)).toHaveProperty('error');
  });
  it('reverse: original from final and %', () => {
    expect(original(110, 10)).toEqual({ value: 100 });
    expect(original(80, -20)).toEqual({ value: 100 });
    expect(original(115, 15)).toEqual({ value: 100 });
    expect(original(5, -100)).toHaveProperty('error');
    expect(original(NaN, 5)).toHaveProperty('error');
  });
});
