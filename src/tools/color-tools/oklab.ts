// OKLab / OKLCH maths (Björn Ottosson, 2020) and gamut mapping into sRGB.
import { clamp, mod, toLinear, type Rgba } from './color';

export interface Oklab { l: number; a: number; b: number }
export interface Oklch { l: number; c: number; h: number }
type Rgb = { r: number; g: number; b: number };

const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055);

export function rgbToOklab({ r, g, b }: Rgb): Oklab {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Unclamped: channels outside 0–255 mean the colour is outside sRGB. */
export function oklabToRgb({ l: L, a, b }: Oklab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

export function rgbToOklch(c: Rgb): Oklch {
  const { l, a, b } = rgbToOklab(c);
  const ch = Math.hypot(a, b);
  return { l, c: ch, h: ch < 1e-4 ? 0 : mod((Math.atan2(b, a) * 180) / Math.PI, 360) };
}

export function oklchToRgb({ l, c, h }: Oklch): Rgb {
  const rad = (h * Math.PI) / 180;
  return oklabToRgb({ l, a: c * Math.cos(rad), b: c * Math.sin(rad) });
}

const inGamut = (c: Rgb) => [c.r, c.g, c.b].every((v) => v >= -0.5 && v <= 255.5);

/** OKLCH → sRGB, reducing chroma until it fits (keeps lightness and hue). */
export function oklchToRgbInGamut(o: Oklch): Rgba {
  let c = oklchToRgb(o);
  if (!inGamut(c)) {
    let lo = 0, hi = o.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToRgb({ ...o, c: mid }))) lo = mid; else hi = mid;
    }
    c = oklchToRgb({ ...o, c: lo });
  }
  return { r: clamp(c.r, 0, 255), g: clamp(c.g, 0, 255), b: clamp(c.b, 0, 255), a: 1 };
}
