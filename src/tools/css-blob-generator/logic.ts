import { css, type Rgba } from '../color-tools/color';
import { firstError, px, type Decl } from '../css-pattern-generator/logic';

/**
 * An organic blob is an 8-value border-radius: "tl tr br bl / tl tr br bl" in percent.
 * Opposite corners on each edge add up to 100%, so the curves meet smoothly with no flat sides.
 */
export type Shape = [number, number, number, number, number, number, number, number];

export const shapeText = (s: Shape) => `${s.slice(0, 4).map((v) => `${v}%`).join(' ')} / ${s.slice(4).map((v) => `${v}%`).join(' ')}`;

/** Parse "a% b% c% d% / e% f% g% h%" (the % signs are optional). Null if it isn't 8 values in 0–100. */
export function parseShape(text: string): Shape | null {
  const m = /^\s*([^/]+)\/([^/]+)$/.exec(text);
  if (!m) return null;
  const halves = [m[1], m[2]].map((half) => half.trim().split(/\s+/));
  if (halves.some((h) => h.length !== 4)) return null;
  const vals = halves.flat();
  const nums = vals.map((v) => (/^\d+(\.\d+)?%?$/.test(v) ? Number(v.replace('%', '')) : NaN));
  return nums.every((n) => n >= 0 && n <= 100) ? (nums as Shape) : null;
}

/** A new random blob. `wobble` 0–45: how far corners may stray from a circle's 50%. `rng` is lib/random (loaded on click). */
export function randomShape(wobble: number, rng: { randInt: (min: number, max: number) => number }): Shape {
  const w = Math.round(Math.min(45, Math.max(0, wobble)));
  const r = () => rng.randInt(50 - w, 50 + w);
  const top = r(), bottom = r(), left = r(), right = r();
  // horizontal radii: tl + tr = 100 (top edge), br + bl = 100 (bottom edge)
  // vertical radii:   tl + bl = 100 (left edge), tr + br = 100 (right edge)
  return [top, 100 - top, 100 - bottom, bottom, left, right, 100 - right, 100 - left];
}

export interface BlobInput { shape: Shape; width: number; height: number; color: Rgba; color2: Rgba | null }

export const validateBlob = (i: BlobInput) => firstError([['Width', i.width, 10, 1000], ['Height', i.height, 10, 1000]]);

export function blobDecls(i: BlobInput): Decl[] {
  return [
    ['width', px(i.width)],
    ['height', px(i.height)],
    ['border-radius', shapeText(i.shape)],
    ['background', i.color2 ? `linear-gradient(135deg, ${css(i.color)}, ${css(i.color2)})` : css(i.color)],
  ];
}
