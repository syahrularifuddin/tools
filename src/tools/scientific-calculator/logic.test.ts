import { describe, expect, it } from 'vitest';
import { evaluate, openParens, type Angle } from './logic';

const ev = (s: string, angle: Angle = 'deg', ans?: number) => {
  const r = evaluate(s, { angle, ans });
  return 'value' in r ? r.value : r.error;
};

describe('scientific calculator', () => {
  it('precedence and associativity', () => {
    expect(ev('2+3*4')).toBe(14);
    expect(ev('(2+3)*4')).toBe(20);
    expect(ev('10-4-3')).toBe(3);
    expect(ev('2^3^2')).toBe(512);
    expect(ev('-2^2')).toBe(-4);
    expect(ev('2^-1')).toBe(0.5);
    expect(ev('8/2/2')).toBe(2);
    expect(ev('2**10')).toBe(1024);
    expect(ev('(1+2)^3 - 0.1')).toBe(26.9);
  });
  it('no float noise', () => {
    expect(ev('0.1+0.2')).toBe(0.3);
    expect(ev('1.1^2')).toBe(1.21);
    expect(ev('3*1.1')).toBe(3.3);
  });
  it('unicode operators and implicit multiplication', () => {
    expect(ev('6×7')).toBe(42);
    expect(ev('9÷3')).toBe(3);
    expect(ev('5−8')).toBe(-3);
    expect(ev('2π')).toBeCloseTo(2 * Math.PI, 12);
    expect(ev('3(4)')).toBe(12);
    expect(ev('(1+2)(3+4)')).toBe(21);
    expect(ev('2sin(30)')).toBe(1);
    expect(ev('√16')).toBe(4);
    expect(ev('√(9)+∛27')).toBe(6);
    expect(ev('5²')).toBe(25);
    expect(ev('2 3')).toMatch(/Missing operator/);
  });
  it('exponent notation vs the constant e', () => {
    expect(ev('2e3')).toBe(2000);
    expect(ev('1.5e-3')).toBe(0.0015);
    expect(ev('2e')).toBeCloseTo(2 * Math.E, 12);
    expect(ev('e^1')).toBeCloseTo(Math.E, 12);
    expect(ev('ln(e)')).toBe(1);
  });
  it('trig in degrees is exact at special angles', () => {
    expect(ev('sin(180)')).toBe(0);
    expect(ev('sin(30)')).toBe(0.5);
    expect(ev('cos(90)')).toBe(0);
    expect(ev('cos(60)')).toBe(0.5);
    expect(ev('tan(45)')).toBe(1);
    expect(ev('tan(90)')).toMatch(/undefined/);
    expect(ev('sin(-270)')).toBe(1);
    expect(ev('asin(0.5)')).toBe(30);
    expect(ev('atan(1)')).toBe(45);
    expect(ev('asin(2)')).toMatch(/−1 to 1/);
  });
  it('trig in radians', () => {
    expect(ev('sin(π)', 'rad')).toBe(0);
    expect(ev('cos(π)', 'rad')).toBe(-1);
    expect(ev('cos(π/2)', 'rad')).toBe(0);
    expect(ev('sin(π/6)', 'rad')).toBe(0.5);
    expect(ev('tan(π/2)', 'rad')).toMatch(/undefined/);
    expect(ev('sin(1e-20)', 'rad')).toBe(1e-20);
    expect(ev('asin(1)', 'rad')).toBeCloseTo(Math.PI / 2, 14);
  });
  it('logs, roots, hyperbolic', () => {
    expect(ev('log(1000)')).toBe(3);
    expect(ev('log2(8)')).toBe(3);
    expect(ev('log 100')).toBe(2);
    expect(ev('ln(0)')).toMatch(/above 0/);
    expect(ev('sqrt(-1)')).toMatch(/not real/);
    expect(ev('cbrt(-8)')).toBe(-2);
    expect(ev('(-8)^(1/3)')).toBe(-2);
    expect(ev('(-8)^0.5')).toMatch(/not real/);
    expect(ev('abs(-3)')).toBe(3);
    expect(ev('exp(0)')).toBe(1);
    expect(ev('sinh(0)+cosh(0)')).toBe(1);
    expect(ev('acosh(0.5)')).toMatch(/≥ 1/);
  });
  it('factorial and percent', () => {
    expect(ev('5!')).toBe(120);
    expect(ev('0!')).toBe(1);
    expect(ev('3!!')).toBe(720);
    expect(ev('2.5!')).toMatch(/whole/);
    expect(ev('171!')).toMatch(/too large/);
    expect(ev('50%')).toBe(0.5);
    expect(ev('50+10%')).toBe(55);
    expect(ev('50-10%')).toBe(45);
    expect(ev('200*15%')).toBe(30);
  });
  it('Ans', () => {
    expect(ev('Ans*2', 'deg', 21)).toBe(42);
    expect(ev('ans+1')).toBe(1);
  });
  it('errors', () => {
    expect(ev('')).toMatch(/Enter/);
    expect(ev('1/0')).toBe('Division by zero');
    expect(ev('0^-1')).toBe('Division by zero');
    expect(ev('2+')).toMatch(/Missing a number/);
    expect(ev('2)')).toBe('Missing (');
    expect(ev('()')).toMatch(/Empty/);
    expect(ev('foo(2)')).toMatch(/Unknown name "foo"/);
    expect(ev('2 # 3')).toMatch(/Unexpected "#"/);
    expect(ev('1,5')).toMatch(/Unexpected ","/);
    expect(ev('10^400')).toBe('Result too large');
    expect(ev('sin')).toMatch(/needs a value/);
    expect(ev('*3')).toMatch(/Missing a number before/);
  });
  it('auto-closes parentheses', () => {
    expect(ev('(2+3')).toBe(5);
    expect(ev('sin(30')).toBe(0.5);
    expect(ev('2*(3+(4')).toBe(14);
    expect(openParens('2*(3+(4)')).toBe(1);
  });
  it('decimal comma when the locale uses it', () => {
    const r = evaluate('1,5*2', { angle: 'deg', dec: ',' });
    expect(r).toEqual({ value: 3 });
  });
  it('result strings re-parse', () => {
    expect(ev(String(1e21) + '+0')).toBe(1e21);
    expect(ev('1e-7*10')).toBe(1e-6);
  });
  it('trig on huge angles', () => {
    expect(ev('sin(1e20)')).toBeCloseTo(-0.984808, 6);
    expect(ev('sin(36000030)')).toBeCloseTo(0.5, 12);
    expect(ev('cos(1e14)', 'rad')).toBeCloseTo(Math.cos(1e14), 12);
  });
  it('tiny offsets from multiples of 90° are not snapped', () => {
    expect(ev('sin(1e-14)')).toBeCloseTo(1.745329e-16, 20);
    expect(typeof ev('tan(90.00000000000001)')).toBe('number');
    expect(ev('sin(-90)')).toBe(-1);
    expect(ev('cos(-180)')).toBe(-1);
  });
  it('angles just off a multiple of 90° keep their digits', () => {
    expect(ev('cos(90.00000000000001)')).toBeCloseTo(-2.48026204302836e-16, 28);
    expect(ev('tan(90.00000000000001)') as number / -4.03183205101593e15).toBeCloseTo(1, 10);
    expect(ev('cos(90.0000000001)') as number / -1.74536039967906e-12).toBeCloseTo(1, 10);
    expect(ev('sin(1e20)')).toBeCloseTo(-0.984807753012208, 14);
  });
  it('typed near-π radians keep real tiny values; cos and tan agree', () => {
    expect(ev('sin(3.14159265358979)', 'rad')).toBeCloseTo(3.23e-15, 16);
    expect(ev('sin(pi)', 'rad')).toBe(0);
    expect(ev('cos(1.5707963267949)', 'rad')).not.toBe(0);
    expect(typeof ev('tan(1.5707963267949)', 'rad')).toBe('number');
    expect(typeof ev('tan(pi/2)', 'rad')).toBe('string');
  });
});
