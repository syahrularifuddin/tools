// Full colour API: everything in color.ts and oklab.ts, CSS names (importing this turns on name and
// oklab()/oklch() parsing), and the rarer formats. Generator pages import color.ts instead to keep
// first paint light; this module stays the one-stop import for the colour tools.
import { clamp, mod, num, rgbToHsl, rgbToHsv, hslToRgb, type Rgba, type Hwb } from './color';
import { rgbToOklab, rgbToOklch } from './oklab';
import './names';

export * from './color';
export * from './oklab';
export { namedColors, nameOf, nearestName } from './names';

export interface Cmyk { c: number; m: number; y: number; k: number }
type Rgb = { r: number; g: number; b: number };

export function hsvToRgb({ h, s, v }: { h: number; s: number; v: number }): Rgb {
  const S = clamp(s, 0, 100) / 100, V = clamp(v, 0, 100) / 100;
  const f = (n: number) => { const k = mod(n + h / 60, 6); return 255 * (V - V * S * Math.max(0, Math.min(k, 4 - k, 1))); };
  return { r: f(5), g: f(3), b: f(1) };
}

export function rgbToHwb(c: Rgb): Hwb {
  const { h, s, v } = rgbToHsv(c);
  return { h, w: ((100 - s) * v) / 100, b: 100 - v };
}

export function rgbToCmyk({ r, g, b }: Rgb): Cmyk {
  const R = r / 255, G = g / 255, B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return { c: ((1 - R - k) / (1 - k)) * 100, m: ((1 - G - k) / (1 - k)) * 100, y: ((1 - B - k) / (1 - k)) * 100, k: k * 100 };
}

export function cmykToRgb({ c, m, y, k }: Cmyk): Rgb {
  const K = 1 - clamp(k, 0, 100) / 100;
  return { r: 255 * (1 - clamp(c, 0, 100) / 100) * K, g: 255 * (1 - clamp(m, 0, 100) / 100) * K, b: 255 * (1 - clamp(y, 0, 100) / 100) * K };
}

const aPart = (c: Rgba, comma = false) => (c.a < 1 ? (comma ? `, ${num(c.a, 3)}` : ` / ${num(c.a, 3)}`) : '');

export function hslString(c: Rgba): string {
  const { h, s, l } = rgbToHsl(c);
  return c.a < 1 ? `hsla(${num(h, 0)}, ${num(s, 0)}%, ${num(l, 0)}%${aPart(c, true)})` : `hsl(${num(h, 0)}, ${num(s, 0)}%, ${num(l, 0)}%)`;
}
export function hwbString(c: Rgba): string {
  const { h, w, b } = rgbToHwb(c);
  return `hwb(${num(h, 0)} ${num(w, 0)}% ${num(b, 0)}%${aPart(c)})`;
}
export function hsvString(c: Rgba): string {
  const { h, s, v } = rgbToHsv(c);
  return `hsv(${num(h, 0)}, ${num(s, 0)}%, ${num(v, 0)}%)`;
}
export function cmykString(c: Rgba): string {
  const { c: C, m, y, k } = rgbToCmyk(c);
  return `cmyk(${num(C, 0)}%, ${num(m, 0)}%, ${num(y, 0)}%, ${num(k, 0)}%)`;
}
export function oklabString(c: Rgba): string {
  const { l, a, b } = rgbToOklab(c);
  return `oklab(${num(l * 100, 2)}% ${num(a, 4)} ${num(b, 4)}${aPart(c)})`;
}
export function oklchString(c: Rgba): string {
  const { l, c: ch, h } = rgbToOklch(c);
  return `oklch(${num(l * 100, 2)}% ${num(ch, 4)} ${num(h, 2)}${aPart(c)})`;
}

/** Lighten (amount > 0) or darken (< 0) by HSL lightness points. */
export function shiftLightness(c: Rgba, amount: number): Rgba {
  const h = rgbToHsl(c);
  return { ...hslToRgb({ ...h, l: clamp(h.l + amount, 0, 100) }), a: c.a };
}
