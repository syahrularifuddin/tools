// Frame and shape maths for border, rounded corners, circle crop and profile pictures. Pure; units are pixels.
import type { Rect } from '../image-resize/logic';

export type Mode = 'border' | 'rounded' | 'circle' | 'avatar';

export interface Box { x: number; y: number; w: number; h: number; r: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const px = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);

/** A corner radius can't exceed half the short side (then it is a full semicircle). */
export const clampRadius = (r: number, w: number, h: number) => (Number.isFinite(r) ? clamp(r, 0, Math.min(w, h) / 2) : 0);

/** Radius from a percentage of the short side: 50 % turns the short side into a semicircle. */
export const radiusFromPct = (pct: number, w: number, h: number) => (Math.min(w, h) * clamp(Number.isFinite(pct) ? pct : 0, 0, 50)) / 100;

/**
 * Canvas for a w × h image with a border of `border` px and `margin` px of background around it.
 * `inner` is where the image goes, `outer` the bordered box; the border's outer radius grows by
 * the border width so the band has an even thickness.
 */
export function frameLayout(w: number, h: number, o: { margin: number; border: number; radius: number }) {
  const m = px(o.margin), b = px(o.border), r = clampRadius(o.radius, w, h);
  return {
    W: w + 2 * (m + b), H: h + 2 * (m + b),
    outer: { x: m, y: m, w: w + 2 * b, h: h + 2 * b, r: r ? r + b : 0 } satisfies Box,
    inner: { x: m + b, y: m + b, w, h, r } satisfies Box,
  };
}

/**
 * Square crop for a round or square avatar. `zoom` ≥ 1 shrinks the square (1 = the short side);
 * `panX`/`panY` from -100 (left/top edge) to 100 (right/bottom edge) move it within the image.
 */
export function avatarCrop(w: number, h: number, zoom: number, panX: number, panY: number): Rect {
  const side = Math.max(1, Math.round(Math.min(w, h) / clamp(Number.isFinite(zoom) ? zoom : 1, 1, 20)));
  const f = (p: number) => clamp(Number.isFinite(p) ? p : 0, -100, 100) / 100;
  const x = Math.round((w - side) / 2 * (1 + f(panX)));
  const y = Math.round((h - side) / 2 * (1 + f(panY)));
  return { x: clamp(x, 0, w - side), y: clamp(y, 0, h - side), w: side, h: side };
}

/** Output side for an avatar: a fixed size, or the crop's own size for "original". */
export const avatarSize = (size: string, crop: Rect) => (size === 'original' ? crop.w : clamp(Math.round(Number(size)) || crop.w, 16, 4096));

/** Tool options (toolState defaults) for a mode. */
export const defaults = (mode: Mode) => ({
  border: mode === 'border' ? 8 : 0, borderColor: '#ffffff', margin: mode === 'border' ? 32 : 0,
  transparent: mode === 'rounded', background: '#e8ecf2', radius: mode === 'rounded' ? 12 : 0, shadow: mode === 'border' ? 24 : 0,
  zoom: 100, panX: 0, panY: 0, shape: 'circle', size: mode === 'avatar' ? '512' : 'original', ring: 0, ringColor: '#ffffff', fill: false,
});
export type State = ReturnType<typeof defaults>;
