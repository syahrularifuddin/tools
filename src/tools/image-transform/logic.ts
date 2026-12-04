// Geometry for rotate, straighten, flip, ratio crop and frame. Pure maths.
import type { Rect } from '../image-resize/logic';

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Snap cos/sin of right angles to exact 0/±1 so 90° gives a clean swap. */
const trig = (deg: number) => {
  const r = rad(deg);
  const snap = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);
  return { c: snap(Math.cos(r)), s: snap(Math.sin(r)) };
};

/** Bounding box of a w × h image rotated by `deg` (canvas grows to fit, corners filled). */
export function rotatedBox(w: number, h: number, deg: number): { w: number; h: number } {
  const { c, s } = trig(deg);
  return { w: Math.round(Math.abs(w * c) + Math.abs(h * s)), h: Math.round(Math.abs(w * s) + Math.abs(h * c)) };
}

/**
 * Straighten: the zoom needed so a w × h image, rotated by `deg`, still covers a W × H frame
 * with no empty corners (by default the frame is the image's own size).
 */
export function straightenZoom(w: number, h: number, deg: number, W = w, H = h): number {
  const { c, s } = trig(deg);
  const ac = Math.abs(c), as = Math.abs(s);
  return Math.max((W * ac + H * as) / w, (W * as + H * ac) / h);
}

/** Normalise any angle to [0, 360). */
export const normAngle = (deg: number) => ((deg % 360) + 360) % 360;
export const isQuarter = (deg: number) => normAngle(deg) % 90 === 0;

/** "16:9", "1.5", "4x5" -> width/height; null for junk. */
export function parseRatio(text: string): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(?:[:x×/]\s*(\d+(?:\.\d+)?))?\s*$/i.exec(text);
  if (!m) return null;
  const r = m[2] === undefined ? Number(m[1]) : Number(m[1]) / Number(m[2]);
  return Number.isFinite(r) && r > 0 && r < 1000 ? r : null;
}

export type Anchor = 'center' | 'top' | 'bottom' | 'left' | 'right';

/** Largest crop of the given ratio inside w × h, placed by `anchor`. Whole pixels. */
export function ratioCrop(w: number, h: number, ratio: number, anchor: Anchor = 'center'): Rect {
  let cw = w, ch = h;
  if (w / h > ratio) cw = Math.max(1, Math.round(h * ratio));
  else ch = Math.max(1, Math.round(w / ratio));
  let x = Math.round((w - cw) / 2), y = Math.round((h - ch) / 2);
  if (anchor === 'top') y = 0;
  if (anchor === 'bottom') y = h - ch;
  if (anchor === 'left') x = 0;
  if (anchor === 'right') x = w - cw;
  return { x, y, w: cw, h: ch };
}

export interface TransformInput {
  rotate: number;      // degrees, any
  straighten: boolean; // fill the frame (zoom) instead of growing the canvas
  pad: number;         // frame width in px
}

/** Final canvas size for a w × h image after rotation and frame. */
export function outputSize(w: number, h: number, t: TransformInput): { w: number; h: number } {
  const quarter = Math.round(normAngle(t.rotate) / 90) % 2 === 1;
  const box = t.straighten
    ? (quarter ? { w: h, h: w } : { w, h })
    : rotatedBox(w, h, t.rotate);
  const pad = Math.max(0, Math.round(t.pad || 0));
  return { w: box.w + 2 * pad, h: box.h + 2 * pad };
}
