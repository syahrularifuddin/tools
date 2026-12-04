import { describe, expect, it } from 'vitest';
import { log, antilog, parseBase, type Result } from './logic';

const v = (r: Result) => ('value' in r ? r.value : r.error);

describe('logarithm', () => {
  it('known answers', () => {
    expect(v(log(1000, 10))).toBe(3);
    expect(v(log(1024, 2))).toBe(10);
    expect(v(log(243, 3))).toBe(5);
    expect(v(log(Math.E, Math.E))).toBe(1);
    expect(v(log(1, 7))).toBe(0);
    expect(v(log(0.001, 10))).toBe(-3);
    expect(v(log(8, 0.5))).toBe(-3);
    expect(v(log(2, 10))).toBeCloseTo(0.30103, 5);
    expect(v(log(10, Math.E))).toBeCloseTo(2.302585093, 9);
  });
  it('validation', () => {
    expect(v(log(0, 10))).toMatch(/greater than 0/);
    expect(v(log(-5, 10))).toMatch(/greater than 0/);
    expect(v(log(5, 1))).toMatch(/cannot be 1/);
    expect(v(log(5, 0))).toMatch(/greater than 0/);
    expect(v(log(5, -2))).toMatch(/greater than 0/);
    expect(v(log(NaN, 10))).toMatch(/Enter/);
  });
  it('antilog', () => {
    expect(v(antilog(3, 10))).toBe(1000);
    expect(v(antilog(-1, 2))).toBe(0.5);
    expect(v(antilog(1, Math.E))).toBeCloseTo(Math.E, 13);
    expect(v(antilog(0.5, 100))).toBe(10);
    expect(v(antilog(400, 10))).toMatch(/too large/);
  });
  it('base parsing', () => {
    expect(parseBase('e', Number)).toBe(Math.E);
    expect(parseBase(' E ', Number)).toBe(Math.E);
    expect(parseBase('2', Number)).toBe(2);
  });
});
