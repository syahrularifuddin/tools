import { describe, expect, it } from 'vitest';
import { hex, hslText, hslToRgb, luminance, presets, randomColor, rgbText, rgbToHsl, textOn, validate, type Ranges } from './logic';
import { seeded } from '../random-number/test-rng';

const full: Ranges = { hue: [0, 360], sat: [0, 100], light: [0, 100] };

describe('random colour', () => {
  it('converts known colours', () => {
    expect(hslToRgb({ h: 0, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 0 });
    expect(hslToRgb({ h: 120, s: 100, l: 25 })).toEqual({ r: 0, g: 128, b: 0 });
    expect(hslToRgb({ h: 210, s: 50, l: 60 })).toEqual({ r: 102, g: 153, b: 204 });
    expect(rgbToHsl({ r: 102, g: 153, b: 204 })).toEqual({ h: 210, s: 50, l: 60 });
    expect(rgbToHsl({ r: 128, g: 128, b: 128 })).toEqual({ h: 0, s: 0, l: 50 });
    expect(hex({ r: 29, g: 92, b: 240 })).toBe('#1d5cf0');
    expect(rgbText({ r: 1, g: 2, b: 3 })).toBe('rgb(1, 2, 3)');
    expect(hslText({ r: 255, g: 0, b: 0 })).toBe('hsl(0, 100%, 50%)');
  });

  it('round-trips every hue at full saturation', () => {
    for (let h = 0; h < 360; h += 15) expect(rgbToHsl(hslToRgb({ h, s: 100, l: 50 })).h).toBe(h);
  });

  it('picks readable text', () => {
    expect(textOn({ r: 255, g: 255, b: 255 })).toBe('#000000');
    expect(textOn({ r: 0, g: 0, b: 0 })).toBe('#ffffff');
    expect(textOn({ r: 255, g: 255, b: 0 })).toBe('#000000');
    expect(textOn({ r: 0, g: 0, b: 255 })).toBe('#ffffff');
    expect(luminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 9);
    // whichever is chosen reaches AA for every grey
    for (let v = 0; v < 256; v++) {
      const c = { r: v, g: v, b: v }, L = luminance(c);
      const ratio = textOn(c) === '#000000' ? (L + 0.05) / 0.05 : 1.05 / (L + 0.05);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('respects ranges, including a hue range that wraps through red', () => {
    const rng = seeded(4);
    const r: Ranges = { hue: [330, 30], sat: [80, 100], light: [40, 60] };
    for (let k = 0; k < 500; k++) {
      const hsl = rgbToHsl(randomColor(r, rng));
      expect(hsl.h >= 328 || hsl.h <= 32).toBe(true); // ±2° rounding through RGB
      expect(hsl.s).toBeGreaterThanOrEqual(78);
      expect(hsl.l).toBeGreaterThanOrEqual(39);
      expect(hsl.l).toBeLessThanOrEqual(61);
    }
  });

  it('pastel colours are light', () => {
    const rng = seeded(9);
    for (let k = 0; k < 200; k++) expect(rgbToHsl(randomColor(presets.pastel, rng)).l).toBeGreaterThanOrEqual(77);
  });

  it('unconstrained colours cover the whole cube evenly', () => {
    const rng = seeded(1);
    const top = [0, 0];
    for (let k = 0; k < 20000; k++) top[randomColor(null, rng).r >= 128 ? 1 : 0]++;
    expect(Math.abs(top[0] - 10000)).toBeLessThan(400);
    expect(randomColor(null, seeded(3))).toEqual(randomColor(null, seeded(3)));
  });

  it('validates', () => {
    expect(validate(full, 5)).toBeNull();
    expect(validate(full, 0)).toMatch(/Colours/);
    expect(validate({ ...full, sat: [80, 20] }, 5), 'from > to').toMatch(/from/);
    expect(validate({ ...full, hue: [0, 400] }, 5)).toMatch(/Hue/);
    expect(validate({ ...full, light: [0, NaN] }, 5)).toMatch(/number/);
  });
});
