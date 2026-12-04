import { describe, it, expect } from 'vitest';
import { parseColor, toHex, rgbToOklch } from '../color-tools/logic';
import { harmony, tintsShades, scale, exportScale, tokenName, HARMONIES } from './logic';

const c = (s: string) => parseColor(s)!;
const hexes = (xs: { r: number; g: number; b: number; a: number }[]) => xs.map((x) => toHex(x));

describe('harmonies on the colour wheel', () => {
  it('known rotations of pure red', () => {
    expect(hexes(harmony(c('#ff0000'), 'complementary'))).toEqual(['#ff0000', '#00ffff']);
    expect(hexes(harmony(c('#ff0000'), 'triadic'))).toEqual(['#ff0000', '#00ff00', '#0000ff']);
    expect(hexes(harmony(c('#ff0000'), 'square'))).toEqual(['#ff0000', '#80ff00', '#00ffff', '#8000ff']);
    expect(hexes(harmony(c('#ff0000'), 'analogous'))).toEqual(['#ff0080', '#ff0000', '#ff8000']);
    expect(hexes(harmony(c('#ff0000'), 'split'))).toEqual(['#ff0000', '#00ff80', '#0080ff']);
  });
  it('monochromatic keeps the hue, grey stays grey', () => {
    expect(harmony(c('#ff0000'), 'monochromatic')).toHaveLength(5);
    for (const x of harmony(c('#808080'), 'complementary')) expect(x.r === x.g && x.g === x.b).toBe(true);
    expect(HARMONIES).toHaveLength(6);
  });
});

describe('tints and shades', () => {
  it('mixes with white and black', () => {
    const { tints, shades } = tintsShades(c('#ff0000'));
    expect(toHex(tints[4])).toBe('#ff8080');
    expect(toHex(shades[4])).toBe('#800000');
    expect(tints).toHaveLength(9);
  });
});

describe('50–950 scale', () => {
  it('anchors the base colour at the closest step', () => {
    const s = scale(c('#ff0000'));
    expect(s.map((x) => x.step)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
    expect(s.find((x) => x.isBase)!.step).toBe(500);
    expect(toHex(s[5].color)).toBe('#ff0000');
    const light = scale(c('#eef2ff'));
    expect(light.find((x) => x.isBase)!.step).toBeLessThanOrEqual(100);
  });
  it('gets darker step by step and keeps the hue', () => {
    const s = scale(c('#1d5cf0'));
    const ls = s.map((x) => rgbToOklch(x.color).l);
    for (let i = 1; i < ls.length; i++) expect(ls[i]).toBeLessThan(ls[i - 1]);
    for (const x of s) for (const v of [x.color.r, x.color.g, x.color.b]) expect(Number.isInteger(v) && v >= 0 && v <= 255).toBe(true);
  });
  it('handles black, white and grey', () => {
    for (const base of ['#000000', '#ffffff', '#777777']) expect(scale(c(base))).toHaveLength(11);
  });
});

describe('export', () => {
  it('writes CSS, @theme and JSON', () => {
    const s = scale(c('#ff0000'));
    expect(exportScale(s, 'Brand Red', 'css')).toContain('--color-brand-red-500: #ff0000;');
    expect(exportScale(s, 'brand', 'theme').startsWith('@theme {')).toBe(true);
    expect(JSON.parse(exportScale(s, 'brand', 'json')).brand['500']).toBe('#ff0000');
    expect(tokenName('  !! ')).toBe('color');
  });
});
