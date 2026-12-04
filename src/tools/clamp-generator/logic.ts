// Fluid clamp() maths for the type and spacing tools. The straight-line formula lives in the v1
// viewport-units tool (fluidClamp/clampAt); this adds px output, the worked steps, and a clamp() parser.
import { fluidClamp, clampAt, validateClamp, type ClampInput } from '../viewport-units/logic';

export { clampAt, type ClampInput };

const r4 = (n: number) => String(Number(n.toFixed(4)) + 0);

export function validate(c: ClampInput): string | null {
  const e = validateClamp(c);
  if (e) return e;
  if (c.minSize <= 0 || c.maxSize <= 0) return 'Sizes must be greater than 0';
  if (c.minSize >= c.maxSize) return 'Max size must be greater than the min size';
  return null;
}

export interface ClampResult {
  css: string;
  /** px per px of viewport width */
  slope: number;
  /** px at a 0px viewport */
  intercept: number;
  /** 100 × slope */
  slopeVw: number;
}

/** clamp() for sizes in px between two viewport widths, written in rem (default) or px. */
export function makeClamp(c: ClampInput, unit: 'rem' | 'px' = 'rem'): ClampResult {
  const slope = (c.maxSize - c.minSize) / (c.maxVw - c.minVw);
  const intercept = c.minSize - slope * c.minVw;
  const slopeVw = slope * 100;
  if (unit === 'rem') return { css: fluidClamp(c).css, slope, intercept, slopeVw };
  const sign = slopeVw < 0 ? '-' : '+';
  const lo = Math.min(c.minSize, c.maxSize), hi = Math.max(c.minSize, c.maxSize);
  return { css: `clamp(${r4(lo)}px, ${r4(intercept)}px ${sign} ${r4(Math.abs(slopeVw))}vw, ${r4(hi)}px)`, slope, intercept, slopeVw };
}

/** A parsed clamp(min, intercept + slope·vw, max), all in px (slope in px per px of viewport). */
export interface ParsedClamp { min: number; max: number; intercept: number; slope: number }

/** px value of one length: px, rem, em (taken as rem) or vw (needs the viewport, so returned separately). */
function term(t: string, root: number): { px: number; vw: number } | null {
  const m = /^([-+]?(?:\d+\.?\d*|\.\d+))(px|rem|em|vw)?$/i.exec(t.replace(/\s+/g, ''));
  if (!m) return null;
  const v = Number(m[1]), u = (m[2] ?? '').toLowerCase();
  if (u === 'vw') return { px: 0, vw: v };
  if (u === 'px' || (u === '' && v === 0)) return { px: v, vw: 0 };
  if (u === 'rem' || u === 'em') return { px: v * root, vw: 0 };
  return null;
}

/** A sum like "0.5rem + 2vw - 1px" → px part and vw part. */
function linear(expr: string, root: number): { px: number; vw: number } | null {
  const s = expr.trim().replace(/^calc\((.*)\)$/i, '$1').replace(/\s+/g, '');
  const parts = s.match(/[-+]?(?:\d+\.?\d*|\.\d+)[a-z]*/gi);
  if (!parts || parts.join('') !== s) return null;
  let px = 0, vw = 0;
  for (const p of parts) {
    const t = term(p, root);
    if (!t) return null;
    px += t.px; vw += t.vw;
  }
  return { px, vw };
}

/** Parse `clamp(1rem, 0.5rem + 2vw, 2rem)`. Lengths may be px, rem/em (× root) or vw (middle only). */
export function parseClamp(input: string, root: number): ParsedClamp | string {
  if (!(root > 0)) return 'Root font size must be greater than 0';
  const m = /^\s*clamp\(\s*([^,]+),\s*(.+?),\s*([^,]+?)\s*\)\s*;?\s*$/i.exec(input);
  if (!m) return 'Write it as clamp(min, preferred, max)';
  const lo = linear(m[1], root), mid = linear(m[2], root), hi = linear(m[3], root);
  if (!lo || !mid || !hi) return 'Use px, rem or vw lengths, e.g. clamp(1rem, 0.5rem + 2vw, 2rem)';
  if (lo.vw || hi.vw) return 'Put vw only in the middle value';
  if (lo.px > hi.px) return 'The min value is larger than the max value';
  return { min: lo.px, max: hi.px, intercept: mid.px, slope: mid.vw / 100 };
}

/** Size in px a parsed clamp() gives at a viewport width. */
export function evalClamp(p: ParsedClamp, vw: number): number {
  return Math.min(Math.max(p.intercept + p.slope * vw, p.min), p.max);
}

/** Viewport widths where the preferred value meets min and max (null when it never does). */
export function bounds(p: ParsedClamp): { from: number; to: number } | null {
  if (p.slope <= 0) return null;
  return { from: (p.min - p.intercept) / p.slope, to: (p.max - p.intercept) / p.slope };
}

/**
 * Suggested line height for text of `px`: about 1.6 at body sizes (≤ 14px) easing to 1.15 for display
 * sizes (≥ 48px), rounded to the nearest 4px baseline.
 */
export function lineHeightFor(px: number): { px: number; ratio: number } {
  const t = Math.min(1, Math.max(0, (px - 14) / (48 - 14)));
  const lh = Math.max(4, Math.round((px * (1.6 - 0.45 * t)) / 4) * 4);
  return { px: lh, ratio: lh / px };
}

/** Viewport widths for preview tables: phones, tablet, laptops, desktop. */
export const COMMON_WIDTHS = [320, 375, 414, 768, 1024, 1280, 1440, 1920];
