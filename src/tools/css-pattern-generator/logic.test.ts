import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { pattern, validatePattern, cssBlock, styleAttr, px, firstError, PATTERNS, type PatternInput } from './logic';

const base: PatternInput = { pattern: 'diagonal', bg: parseColor('#ffffff')!, fg: parseColor('#000000')!, size: 20, weight: 25 };

describe('helpers', () => {
  it('formats blocks and styles', () => {
    expect(cssBlock('.a', [['color', 'red'], ['margin', '0']])).toBe('.a {\n  color: red;\n  margin: 0;\n}');
    expect(styleAttr([['color', 'red'], ['margin', '0']])).toBe('color: red; margin: 0');
    expect(px(-0.001)).toBe('0px');
    expect(px(1.005 + 0.0001)).toBe('1.01px');
  });
  it('range checks', () => {
    expect(firstError([['A', 5, 0, 10]])).toBeNull();
    expect(firstError([['A', NaN, 0, 10]])).toBe('A: enter a number.');
    expect(firstError([['A', 11, 0, 10]])).toBe('A must be between 0 and 10.');
  });
});

describe('pattern', () => {
  it('stripes put the pattern colour in the first weight share', () => {
    expect(pattern(base)).toEqual([['background', 'repeating-linear-gradient(45deg, #000000 0 5px, #ffffff 5px 20px)']]);
    expect(pattern({ ...base, pattern: 'stripes-v' })[0][1]).toContain('90deg');
    expect(pattern({ ...base, pattern: 'stripes-h' })[0][1]).toContain('(0deg');
  });
  it('dots size the dot by weight', () => {
    const d = Object.fromEntries(pattern({ ...base, pattern: 'dots', weight: 50 }));
    expect(d['background-image']).toBe('radial-gradient(circle, #000000 5px, transparent 5.5px)');
    expect(d['background-size']).toBe('20px 20px');
  });
  it('checker and zigzag tile at the size', () => {
    expect(pattern({ ...base, pattern: 'checker' })[0][1]).toBe('conic-gradient(#000000 25%, #ffffff 0 50%, #000000 0 75%, #ffffff 0)');
    const z = Object.fromEntries(pattern({ ...base, pattern: 'zigzag' }));
    expect(z['background-position']).toBe('-10px 0, -10px 0, 0 0, 0 0');
  });
  it('keeps translucent colours', () => {
    expect(pattern({ ...base, fg: parseColor('rgb(0 0 0 / 50%)')! })[0][1]).toContain('rgba(0, 0, 0, 0.5)');
  });
  it('every pattern yields declarations', () => {
    for (const p of PATTERNS) expect(pattern({ ...base, pattern: p.value }).length).toBeGreaterThan(0);
  });
  it('validates', () => {
    expect(validatePattern(base)).toBeNull();
    expect(validatePattern({ ...base, size: 2 })).toMatch(/Size/);
    expect(validatePattern({ ...base, weight: NaN })).toMatch(/Weight/);
  });
});
