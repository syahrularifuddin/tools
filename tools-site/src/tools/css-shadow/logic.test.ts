import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { shadowValue, shadowCode, validate, px, type Shadow } from './logic';

const L = (x: number, y: number, blur: number, spread: number, c: string, inset = false): Shadow => ({ x, y, blur, spread, color: parseColor(c), inset });

describe('box-shadow', () => {
  it('writes one and several layers', () => {
    const one = [L(0, 4, 12, 0, 'rgb(0 0 0 / 0.15)')];
    expect(shadowValue(one, 'box')).toBe('0 4px 12px 0 rgba(0, 0, 0, 0.15)');
    expect(shadowCode(one, 'box')).toBe('box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.15);');
    const two = [...one, L(-2, 1.5, 0, 3, '#1d5cf0', true)];
    expect(shadowValue(two, 'box')).toBe('0 4px 12px 0 rgba(0, 0, 0, 0.15), inset -2px 1.5px 0 3px #1d5cf0');
    expect(shadowCode(two, 'box')).toBe('box-shadow:\n  0 4px 12px 0 rgba(0, 0, 0, 0.15),\n  inset -2px 1.5px 0 3px #1d5cf0;');
  });
});

describe('text-shadow', () => {
  it('ignores spread and inset', () => {
    expect(shadowCode([L(2, 2, 4, 9, '#000', true)], 'text')).toBe('text-shadow: 2px 2px 4px #000000;');
  });
});

describe('validate', () => {
  it('accepts good layers, rejects bad ones', () => {
    expect(validate([L(0, 0, 0, 0, '#000')], 'box')).toBeNull();
    expect(validate([], 'box')).toMatch(/at least/);
    expect(validate([L(0, 0, -1, 0, '#000')], 'box')).toMatch(/negative/);
    expect(validate([L(NaN, 0, 0, 0, '#000')], 'box')).toMatch(/fill in/);
    expect(validate([L(0, 0, 0, 5000, '#000')], 'box')).toMatch(/between/);
    expect(validate([L(0, 0, 0, NaN, '#000')], 'text')).toBeNull();
    expect(validate([L(0, 0, 0, 0, 'blurple')], 'text')).toMatch(/colour/);
  });
  it('formats zero without a unit', () => {
    expect(px(0)).toBe('0');
    expect(px(-0)).toBe('0');
    expect(px(0.125)).toBe('0.13px');
  });
});
