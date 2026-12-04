import * as random from '../../lib/random';

export type Rng = typeof random;
export interface Rgb { r: number; g: number; b: number }
export interface Hsl { h: number; s: number; l: number }
/** Inclusive ranges: hue in degrees (from > to wraps through red), saturation and lightness in %. */
export interface Ranges { hue: [number, number]; sat: [number, number]; light: [number, number] }

export const presets: Record<'pastel' | 'vivid', Ranges> = {
  pastel: { hue: [0, 360], sat: [60, 95], light: [78, 90] },
  vivid: { hue: [0, 360], sat: [85, 100], light: [45, 58] },
};

export const MAX_COLORS = 48;

export function validate(r: Ranges, count: number): string | null {
  const all = [...r.hue, ...r.sat, ...r.light, count];
  if (!all.every(Number.isInteger)) return 'Fill in every field with a whole number.';
  if (!Number.isInteger(count) || count < 1 || count > MAX_COLORS) return `Colours must be a whole number from 1 to ${MAX_COLORS}.`;
  if (r.hue.some((h) => h < 0 || h > 360)) return 'Hue must be between 0 and 360.';
  if ([...r.sat, ...r.light].some((v) => v < 0 || v > 100)) return 'Saturation and lightness must be between 0 and 100.';
  if (r.sat[0] > r.sat[1] || r.light[0] > r.light[1]) return 'Each "from" must not be greater than its "to".';
  return null;
}

/** One random colour. With no ranges every 24-bit colour is equally likely. */
export function randomColor(ranges: Ranges | null, rng: Rng = random): Rgb {
  if (!ranges) {
    const n = rng.randBelow(2 ** 24);
    return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 };
  }
  const [h0, h1] = ranges.hue.map(Math.round);
  const h = h1 - h0 >= 360 ? rng.randBelow(360) : (h0 + rng.randBelow((((h1 - h0) % 360) + 360) % 360 + 1)) % 360;
  const s = rng.randInt(Math.ceil(ranges.sat[0]), Math.floor(ranges.sat[1]));
  const l = rng.randInt(Math.ceil(ranges.light[0]), Math.floor(ranges.light[1]));
  return hslToRgb({ h, s, l });
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const S = s / 100, L = l / 100;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return { r: f(0), g: f(8), b: f(4) };
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return { h: Math.round((h * 60 + 360) % 360) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export const hex = ({ r, g, b }: Rgb) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
export const rgbText = ({ r, g, b }: Rgb) => `rgb(${r}, ${g}, ${b})`;
export const hslText = (c: Rgb) => { const { h, s, l } = rgbToHsl(c); return `hsl(${h}, ${s}%, ${l}%)`; };

/** WCAG relative luminance. */
export function luminance({ r, g, b }: Rgb): number {
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Black or white, whichever contrasts more (always ≥ 4.58:1). */
export function textOn(c: Rgb): '#000000' | '#ffffff' {
  const L = luminance(c);
  return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#000000' : '#ffffff';
}
