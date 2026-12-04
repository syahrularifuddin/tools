import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { gradientCss, gradientCode, validate, type Gradient } from './logic';

const stop = (c: string, pos: number) => ({ color: parseColor(c), pos });
const base: Gradient = { kind: 'linear', angle: 90, shape: 'circle', x: 50, y: 50, stops: [stop('#ff0080', 0), stop('#7928ca', 100)] };

describe('gradientCss', () => {
  it('builds linear, radial and conic', () => {
    expect(gradientCss(base)).toBe('linear-gradient(90deg, #ff0080 0%, #7928ca 100%)');
    expect(gradientCss({ ...base, kind: 'radial', shape: 'ellipse', x: 25, y: 75 })).toBe('radial-gradient(ellipse at 25% 75%, #ff0080 0%, #7928ca 100%)');
    expect(gradientCss({ ...base, kind: 'conic', angle: 45 })).toBe('conic-gradient(from 45deg at 50% 50%, #ff0080 0%, #7928ca 100%)');
  });
  it('sorts stops, normalises angles and keeps alpha', () => {
    const g = { ...base, angle: -90, stops: [stop('#000', 80), stop('rgb(255 0 0 / 0.5)', 12.5)] };
    expect(gradientCss(g)).toBe('linear-gradient(270deg, rgba(255, 0, 0, 0.5) 12.5%, #000000 80%)');
    expect(gradientCss({ ...base, angle: 450 })).toContain('(90deg');
  });
  it('adds a solid fallback', () => {
    expect(gradientCode(base)).toBe('background: #ff0080;\nbackground: linear-gradient(90deg, #ff0080 0%, #7928ca 100%);');
  });
});

describe('validate', () => {
  it('accepts the default', () => expect(validate(base)).toBeNull());
  it('rejects bad input', () => {
    expect(validate({ ...base, stops: [base.stops[0]] })).toMatch(/two/);
    expect(validate({ ...base, stops: [base.stops[0], stop('nope', 50)] })).toMatch(/Stop 2/);
    expect(validate({ ...base, stops: [stop('#000', -1), stop('#fff', 100)] })).toMatch(/positions/);
    expect(validate({ ...base, angle: NaN })).toMatch(/angle/);
    expect(validate({ ...base, kind: 'radial', angle: NaN })).toBeNull();
    expect(validate({ ...base, kind: 'conic', x: 120 })).toMatch(/centre/);
  });
});
