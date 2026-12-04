// Output size for a resize. Pure maths; the drawing lives in ../image-convert/image.ts.
import { MAX_PIXELS } from '../image-convert/formats';

export type ResizeMode = 'fit' | 'fill' | 'stretch' | 'percent';

export interface ResizeInput {
  mode: ResizeMode;
  width: number;    // NaN = not set (fit only)
  height: number;   // NaN = not set (fit only)
  percent: number;
  noEnlarge: boolean;
}

export interface Rect { x: number; y: number; w: number; h: number }
/** Drawn size plus the part of the source to use (fill crops the centre). */
export interface ResizePlan { width: number; height: number; crop: Rect | null }

const set = (n: number) => Number.isFinite(n) && n > 0;
const MAX_SIDE = 16384;

export function validateResize(r: ResizeInput): string | null {
  if (r.mode === 'percent') return set(r.percent) && r.percent <= 1000 ? null : 'Enter a scale between 0 and 1000 %.';
  if (r.mode === 'fit') {
    if (!set(r.width) && !set(r.height)) return 'Enter a width, a height or both.';
  } else if (!set(r.width) || !set(r.height)) return 'Enter both width and height.';
  if ((set(r.width) && r.width > MAX_SIDE) || (set(r.height) && r.height > MAX_SIDE)) return `Sides are limited to ${MAX_SIDE} px.`;
  return null;
}

/** Target size for a source of sw × sh. Always at least 1 × 1, whole pixels. Throws when too big to draw. */
export function planResize(sw: number, sh: number, r: ResizeInput): ResizePlan {
  const whole = (n: number) => Math.max(1, Math.round(n));
  let width = sw, height = sh, crop: Rect | null = null;
  if (r.mode === 'percent') {
    width = sw * r.percent / 100; height = sh * r.percent / 100;
  } else if (r.mode === 'stretch') {
    width = r.width; height = r.height;
  } else if (r.mode === 'fit') {
    const k = Math.min(set(r.width) ? r.width / sw : Infinity, set(r.height) ? r.height / sh : Infinity);
    width = sw * k; height = sh * k;
  } else {
    // fill: cover the box, then crop the overflow evenly from both sides
    const k = Math.max(r.width / sw, r.height / sh);
    const cw = r.width / k, ch = r.height / k;
    crop = { x: (sw - cw) / 2, y: (sh - ch) / 2, w: cw, h: ch };
    width = r.width; height = r.height;
  }
  if (r.noEnlarge && (width > sw || height > sh)) {
    const k = Math.min(sw / width, sh / height);
    width *= k; height *= k;
  }
  const out = { width: whole(width), height: whole(height), crop };
  if (out.width > MAX_SIDE || out.height > MAX_SIDE || out.width * out.height > MAX_PIXELS) {
    throw new Error(`The result would be ${out.width} × ${out.height} px. The limit is ${MAX_SIDE} px per side and ${MAX_PIXELS / 1e6} megapixels: use a smaller size.`);
  }
  return out;
}
