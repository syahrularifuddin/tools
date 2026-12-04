import { describe, expect, it } from 'vitest';
import { power, root, parseExp, type Result } from './logic';

const v = (r: Result) => ('value' in r ? r.value : r.error);
const E = (s: string) => parseExp(s, Number)!;

describe('power', () => {
  it('known answers', () => {
    expect(v(power(2, E('10')))).toBe(1024);
    expect(v(power(3, E('4')))).toBe(81);
    expect(v(power(2, E('-2')))).toBe(0.25);
    expect(v(power(9, E('0.5')))).toBe(3);
    expect(v(power(1.1, E('2')))).toBe(1.21);
    expect(v(power(0, E('0')))).toBe(1);
    expect(v(power(-2, E('3')))).toBe(-8);
  });
  it('negative bases with fractional exponents', () => {
    expect(v(power(-8, E('1/3')))).toBe(-2);
    expect(v(power(-8, E('2/3')))).toBe(4);
    expect(v(power(-32, E('0.2')))).toBe(-2);
    expect(v(power(-8, E('1/2')))).toMatch(/no real/);
    expect(v(power(-8, E('2/6')))).toBe(-2);
    expect(v(power(-8, E('0.5')))).toMatch(/no real/);
  });
  it('exact big integers', () => {
    const r = power(2, E('100'));
    expect('exact' in r && r.exact).toBe(2n ** 100n);
    const big = power(7, E('1000'));
    expect('exact' in big && String(big.exact).length).toBe(846);
    expect('exact' in power(2, E('20'))).toBe(false);
  });
  it('errors', () => {
    expect(v(power(0, E('-1')))).toMatch(/division by zero/);
    expect(v(power(10, E('400.5')))).toMatch(/too large/);
    expect(v(power(10, E('30000')))).toMatch(/too large/);
    const r = power(10, E('400'));
    expect('exact' in r && r.exact).toBe(10n ** 400n);
    expect(v(power(NaN, E('2')))).toMatch(/Enter/);
    expect(parseExp('1/0', Number)).toBeNull();
    expect(parseExp('abc', Number)).toBeNull();
    expect(parseExp('−1/3', Number)).toMatchObject({ p: -1, q: 3 });
  });
});

describe('root', () => {
  it('known answers', () => {
    expect(v(root(81, 2))).toBe(9);
    expect(v(root(27, 3))).toBe(3);
    expect(v(root(-27, 3))).toBe(-3);
    expect(v(root(1024, 10))).toBe(2);
    expect(v(root(2, 2))).toBeCloseTo(Math.SQRT2, 14);
    expect(v(root(16, -2))).toBe(0.25);
    expect(v(root(0, 5))).toBe(0);
    expect(v(root(8, 1.5))).toBe(4);
  });
  it('errors', () => {
    expect(v(root(-16, 2))).toMatch(/square/);
    expect(v(root(-16, 4))).toMatch(/even/);
    expect(v(root(5, 0))).toMatch(/undefined/);
    expect(v(root(0, -2))).toMatch(/zero/i);
    expect(v(root(-8, 1.5))).toMatch(/non-integer/);
  });
});
