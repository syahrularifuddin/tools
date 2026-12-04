// The effect list and each effect's options. Data only (no pixel code), so pages can import it
// up front for their default state; logic.ts maps the ids to pixel ops.

export interface Param {
  key: string; label: string; def: number | string;
  kind?: 'range' | 'color' | 'select';
  min?: number; max?: number; step?: number; suffix?: string; hint?: string;
  /** Measured in image pixels: scaled down with the preview so it looks the same as the export. */
  px?: boolean;
  options?: { value: string; label: string }[];
}
export interface EffectSpec { id: string; name: string; params: Param[] }

export const LOOKS = [
  { value: 'vintage', label: 'Vintage' }, { value: 'faded', label: 'Faded' }, { value: 'noir', label: 'Noir' },
  { value: 'warm', label: 'Warm' }, { value: 'cool', label: 'Cool' }, { value: 'vivid', label: 'Vivid' },
  { value: 'lomo', label: 'Lomo' }, { value: 'dramatic', label: 'Dramatic' },
];

const CVD = [
  { value: 'deuteranopia', label: 'Deuteranopia' }, { value: 'deuteranomaly', label: 'Deuteranomaly' },
  { value: 'protanopia', label: 'Protanopia' }, { value: 'protanomaly', label: 'Protanomaly' },
  { value: 'tritanopia', label: 'Tritanopia' }, { value: 'tritanomaly', label: 'Tritanomaly' },
  { value: 'achromatopsia', label: 'Achromatopsia' },
];

export const EFFECTS: EffectSpec[] = [
  { id: 'filter', name: 'Film look', params: [{ key: 'look', label: 'Look', kind: 'select', def: 'vintage', options: LOOKS }] },
  { id: 'grayscale', name: 'Grayscale', params: [] },
  { id: 'sepia', name: 'Sepia', params: [] },
  { id: 'invert', name: 'Invert', params: [] },
  { id: 'duotone', name: 'Duotone', params: [
    { key: 'dark', label: 'Shadow colour', kind: 'color', def: '#1e2a78' },
    { key: 'light', label: 'Highlight colour', kind: 'color', def: '#ffd166' },
  ] },
  { id: 'posterize', name: 'Posterize', params: [{ key: 'levels', label: 'Levels per channel', def: 4, min: 2, max: 16 }] },
  { id: 'threshold', name: 'Threshold (black and white)', params: [{ key: 'level', label: 'Threshold', def: 128, min: 0, max: 255, hint: 'Pixels at least this bright turn white, the rest black.' }] },
  { id: 'emboss', name: 'Emboss', params: [{ key: 'depth', label: 'Depth', def: 1, min: 0.25, max: 4, step: 0.25, suffix: '×' }] },
  { id: 'edges', name: 'Edge detection (Sobel)', params: [{ key: 'style', label: 'Style', kind: 'select', def: 'light', options: [
    { value: 'light', label: 'Light edges on black' }, { value: 'dark', label: 'Dark lines on white' }] }] },
  { id: 'sketch', name: 'Pencil sketch', params: [{ key: 'radius', label: 'Line softness', def: 8, min: 1, max: 40, suffix: ' px', px: true }] },
  { id: 'halftone', name: 'Halftone', params: [
    { key: 'cell', label: 'Dot spacing', def: 8, min: 3, max: 48, suffix: ' px', px: true },
    { key: 'ink', label: 'Dots', kind: 'select', def: 'black', options: [{ value: 'black', label: 'Black' }, { value: 'colour', label: 'In colour' }] },
  ] },
  { id: 'pixelart', name: 'Pixel art', params: [
    { key: 'size', label: 'Pixel size', def: 8, min: 2, max: 64, suffix: ' px', px: true },
    { key: 'levels', label: 'Colour levels', def: 6, min: 2, max: 16, hint: 'Shades per channel: fewer gives a retro, limited palette.' },
  ] },
  { id: 'colorize', name: 'Colorize', params: [
    { key: 'hue', label: 'Hue', def: 200, min: 0, max: 360, suffix: '°' },
    { key: 'sat', label: 'Saturation', def: 60, min: 0, max: 100, suffix: '%' },
  ] },
  { id: 'vignette', name: 'Vignette', params: [
    { key: 'amount', label: 'Darkness', def: 60, min: 0, max: 100, suffix: '%' },
    { key: 'size', label: 'Clear centre', def: 40, min: 0, max: 95, suffix: '%' },
  ] },
  { id: 'grain', name: 'Film grain', params: [{ key: 'amount', label: 'Grain', def: 30, min: 0, max: 100, suffix: '%' }] },
  { id: 'blur', name: 'Blur', params: [{ key: 'radius', label: 'Radius', def: 6, min: 1, max: 100, suffix: ' px', px: true }] },
  { id: 'sharpen', name: 'Sharpen', params: [
    { key: 'amount', label: 'Amount', def: 100, min: 0, max: 300, suffix: '%' },
    { key: 'radius', label: 'Radius', def: 2, min: 1, max: 10, suffix: ' px', px: true },
  ] },
  { id: 'gamma', name: 'Gamma correction', params: [{ key: 'gamma', label: 'Gamma', def: 1.5, min: 0.2, max: 3, step: 0.05, hint: 'Above 1 brightens the midtones, below 1 darkens them; black and white stay put.' }] },
  { id: 'hue', name: 'Hue shift', params: [{ key: 'deg', label: 'Shift', def: 90, min: -180, max: 180, suffix: '°' }] },
  { id: 'solarize', name: 'Solarize', params: [{ key: 'level', label: 'Threshold', def: 128, min: 0, max: 255, hint: 'Values brighter than this are inverted.' }] },
  { id: 'cvd', name: 'Colour blindness', params: [{ key: 'type', label: 'Vision type', kind: 'select', def: 'deuteranopia', options: CVD }] },
];

export const specOf = (id: string): EffectSpec => EFFECTS.find((e) => e.id === id) ?? EFFECTS[0];

export type Params = Record<string, number | string>;
export type EffectState = { effect: string; strength: number } & Params;

/** Flat tool state: `effect`, `strength` and `<effect>_<key>` for every option of every effect. */
export function effectState(effect: string): EffectState {
  const s: EffectState = { effect: specOf(effect).id, strength: 100 };
  for (const e of EFFECTS) for (const p of e.params) s[`${e.id}_${p.key}`] = p.def;
  return s;
}

/** This effect's options read from the flat state (defaults when missing). */
export function paramsOf(s: Params, id: string): Params {
  const out: Params = {};
  for (const p of specOf(id).params) out[p.key] = s[`${id}_${p.key}`] ?? p.def;
  return out;
}

/** "-grayscale", "-vintage", "-deuteranopia": the output file suffix. */
export function suffixOf(s: Params, id: string): string {
  const named = id === 'filter' || id === 'cvd'; // the look or vision type says more than the effect
  return `-${named ? paramsOf(s, id)[specOf(id).params[0].key] : id}`;
}
