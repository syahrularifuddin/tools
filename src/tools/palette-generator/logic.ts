import { hslToRgb, rgbToHsl, mix, toHex, type Rgba } from '../color-tools/color';
import { rgbToOklch, oklchToRgbInGamut } from '../color-tools/oklab';

export type Harmony = 'complementary' | 'analogous' | 'triadic' | 'split' | 'square' | 'monochromatic';

export const HARMONIES: { value: Harmony; label: string }[] = [
  { value: 'complementary', label: 'Complementary' },
  { value: 'analogous', label: 'Analogous' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'split', label: 'Split complementary' },
  { value: 'square', label: 'Square (tetradic)' },
  { value: 'monochromatic', label: 'Monochromatic' },
];

const OFFSETS: Record<Exclude<Harmony, 'monochromatic'>, number[]> = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  triadic: [0, 120, 240],
  split: [0, 150, 210],
  square: [0, 90, 180, 270],
};

const solid = (c: { r: number; g: number; b: number }): Rgba => ({ r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b), a: 1 });

/** Colour-wheel harmonies: hue rotations on the HSL wheel, keeping saturation and lightness. */
export function harmony(base: Rgba, kind: Harmony): Rgba[] {
  const h = rgbToHsl(base);
  if (kind === 'monochromatic') return [-30, -15, 0, 15, 30].map((d) => (d === 0 ? solid(base) : solid(hslToRgb({ ...h, l: Math.min(95, Math.max(5, h.l + d)) }))));
  return OFFSETS[kind].map((d) => (d === 0 ? solid(base) : solid(hslToRgb({ ...h, h: (h.h + d + 360) % 360 }))));
}

/** Mixes with white (tints) and black (shades) at 10 %, 20 % … 90 %. */
export function tintsShades(base: Rgba): { tints: Rgba[]; shades: Rgba[] } {
  const steps = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  const b = { ...base, a: 1 };
  return {
    tints: steps.map((t) => solid(mix(b, { r: 255, g: 255, b: 255, a: 1 }, t))),
    shades: steps.map((t) => solid(mix(b, { r: 0, g: 0, b: 0, a: 1 }, t))),
  };
}

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
// OKLCH lightness and relative chroma per step, modelled on modern UI colour scales.
const LIGHT = [0.971, 0.936, 0.885, 0.808, 0.711, 0.637, 0.577, 0.505, 0.444, 0.396, 0.258];
const CHROMA = [0.055, 0.135, 0.26, 0.48, 0.81, 1, 1.03, 0.9, 0.75, 0.6, 0.39];

export interface ScaleStep { step: number; color: Rgba; isBase: boolean }

/**
 * A 50–950 scale in OKLCH with the base colour's hue. The step whose lightness is closest to the
 * base colour is the base colour itself; the others are spaced around it and fitted into sRGB.
 */
export function scale(base: Rgba): ScaleStep[] {
  const o = rgbToOklch(base);
  let anchor = 0;
  LIGHT.forEach((l, i) => { if (Math.abs(l - o.l) < Math.abs(LIGHT[anchor] - o.l)) anchor = i; });
  return STEPS.map((step, i) => {
    if (i === anchor) return { step, color: solid(base), isBase: true };
    const c = (o.c * CHROMA[i]) / CHROMA[anchor];
    return { step, color: solid(oklchToRgbInGamut({ l: LIGHT[i], c, h: o.h })), isBase: false };
  });
}

/** CSS custom property name part: lower case, a–z 0–9 and dashes. */
export function tokenName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'color';
}

export function exportScale(steps: ScaleStep[], name: string, as: 'css' | 'json' | 'theme'): string {
  const n = tokenName(name);
  if (as === 'json') return JSON.stringify({ [n]: Object.fromEntries(steps.map((s) => [String(s.step), toHex(s.color)])) }, null, 2);
  const lines = steps.map((s) => `  --color-${n}-${s.step}: ${toHex(s.color)};`).join('\n');
  return as === 'theme' ? `@theme {\n${lines}\n}` : `:root {\n${lines}\n}`;
}
