import { describe, it, expect } from 'vitest';
import {
  parseColor, toHex, rgbString, hslString, hwbString, hsvString, cmykString, oklabString, oklchString,
  rgbToOklch, oklchToRgb, rgbToOklab, rgbToCmyk, cmykToRgb, rgbToHsv, hsvToRgb, rgbToHwb, hwbToRgb, rgbToHsl, hslToRgb,
  contrastRatio, nameOf, namedColors, mix, textOn, oklchToRgbInGamut, num,
} from './logic';

const c = (s: string) => parseColor(s)!;

describe('parseColor', () => {
  it('reads hex forms', () => {
    expect(c('#1d5cf0')).toEqual({ r: 29, g: 92, b: 240, a: 1 });
    expect(c('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(c('1d5cf0')).toEqual({ r: 29, g: 92, b: 240, a: 1 });
    expect(c('#ff000080').a).toBeCloseTo(0.502, 3);
    expect(c('#f008').a).toBeCloseTo(0.533, 3);
  });
  it('reads functions, both syntaxes', () => {
    expect(c('rgb(255, 0, 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(c('rgb(255 0 0 / 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    expect(c('rgba(0,0,255,.25)').a).toBe(0.25);
    expect(c('rgb(100% 50% 0%)')).toEqual({ r: 255, g: 127.5, b: 0, a: 1 });
    expect(toHex(c('hsl(120, 100%, 25%)'))).toBe('#008000');
    expect(toHex(c('hsl(0.5turn 100% 50%)'))).toBe('#00ffff');
    expect(toHex(c('hwb(0 0% 0%)'))).toBe('#ff0000');
    expect(toHex(c('hwb(0 60% 60%)'))).toBe('#808080');
    expect(toHex(c('oklch(62.8% 0.2577 29.23)'))).toBe('#ff0000');
    expect(toHex(c('oklab(1 0 0)'))).toBe('#ffffff');
  });
  it('reads names and transparent', () => {
    expect(toHex(c('RebeccaPurple'))).toBe('#663399');
    expect(c('transparent').a).toBe(0);
    expect(namedColors().size).toBe(148);
  });
  it('rejects junk', () => {
    for (const bad of ['', 'nope', '#12', '#12345', 'rgb(1,2)', 'rgb(a,b,c)', 'hsl()', 'rgb(1 2 3 / )', '#ggg']) expect(parseColor(bad)).toBeNull();
  });
  it('clamps out-of-range channels', () => {
    expect(c('rgb(300 -5 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });
});

describe('conversions (known values)', () => {
  const blue = c('#1d5cf0');
  it('formats every space', () => {
    expect(rgbString(blue)).toBe('rgb(29, 92, 240)');
    expect(hslString(blue)).toBe('hsl(222, 88%, 53%)');
    expect(hsvString(blue)).toBe('hsv(222, 88%, 94%)');
    expect(hwbString(blue)).toBe('hwb(222 11% 6%)');
    expect(cmykString(blue)).toBe('cmyk(88%, 62%, 0%, 6%)');
    expect(hslString(c('#ff0000'))).toBe('hsl(0, 100%, 50%)');
    expect(rgbString(c('rgb(1 2 3 / 0.5)'))).toBe('rgba(1, 2, 3, 0.5)');
  });
  it('OKLab/OKLCH match the reference values', () => {
    const red = rgbToOklch(c('#ff0000'));
    expect(red.l).toBeCloseTo(0.62796, 4);
    expect(red.c).toBeCloseTo(0.25768, 4);
    expect(red.h).toBeCloseTo(29.2339, 2);
    expect(rgbToOklab(c('#ffffff')).l).toBeCloseTo(1, 5);
    expect(rgbToOklch(c('#808080')).c).toBeLessThan(1e-4);
    expect(oklchString(c('#ff0000'))).toBe('oklch(62.8% 0.2577 29.23)');
    expect(oklabString(c('#000'))).toBe('oklab(0% 0 0)');
  });
  it('round-trips through every space', () => {
    for (const hex of ['#1d5cf0', '#000000', '#ffffff', '#808080', '#ff8800', '#663399', '#00ffaa']) {
      const x = c(hex);
      expect(toHex({ ...hslToRgb(rgbToHsl(x)), a: 1 })).toBe(hex);
      expect(toHex({ ...hsvToRgb(rgbToHsv(x)), a: 1 })).toBe(hex);
      expect(toHex({ ...hwbToRgb(rgbToHwb(x)), a: 1 })).toBe(hex);
      expect(toHex({ ...cmykToRgb(rgbToCmyk(x)), a: 1 })).toBe(hex);
      expect(toHex({ ...oklchToRgb(rgbToOklch(x)), a: 1 })).toBe(hex);
    }
  });
  it('maps out-of-gamut OKLCH into sRGB', () => {
    const g = oklchToRgbInGamut({ l: 0.7, c: 0.5, h: 150 });
    for (const v of [g.r, g.g, g.b]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(255); }
  });
});

describe('contrast', () => {
  it('matches WCAG reference pairs', () => {
    expect(contrastRatio(c('#000'), c('#fff'))).toBeCloseTo(21, 5);
    expect(contrastRatio(c('#fff'), c('#fff'))).toBe(1);
    expect(contrastRatio(c('#767676'), c('#fff'))).toBeCloseTo(4.54, 2);
    expect(contrastRatio(c('#777777'), c('#fff'))).toBeCloseTo(4.48, 2);
    expect(contrastRatio(c('#fff'), c('#1d5cf0'))).toBeCloseTo(contrastRatio(c('#1d5cf0'), c('#fff')), 10);
  });
  it('composites translucent text', () => {
    expect(contrastRatio(c('rgb(0 0 0 / 0)'), c('#fff'))).toBeCloseTo(1, 5);
  });
  it('picks readable text', () => {
    expect(textOn(c('#ffff00'))).toBe('#000000');
    expect(textOn(c('#000080'))).toBe('#ffffff');
  });
});

describe('helpers', () => {
  it('names and mixes', () => {
    expect(nameOf(c('#ff0000'))).toBe('red');
    expect(nameOf(c('#123456'))).toBeNull();
    expect(toHex(mix(c('#000'), c('#fff'), 0.5))).toBe('#808080');
    expect(num(-0.0001, 2)).toBe('0');
    expect(num(1.2345, 2)).toBe('1.23');
  });
});
