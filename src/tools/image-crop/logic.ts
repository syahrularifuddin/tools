// Crop rectangle maths for the drag handles and the number fields. Pure; units are image pixels.
import type { Rect } from '../image-resize/logic';

export type Handle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const HANDLES: Exclude<Handle, 'move'>[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const whole = (r: Rect): Rect => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.max(1, Math.round(r.w)), h: Math.max(1, Math.round(r.h)) });

/** Keep a rectangle inside W × H with at least 1 px per side (used for typed values). */
export function clampRect(r: Rect, W: number, H: number): Rect {
  const w = clamp(Math.round(r.w) || 1, 1, W), h = clamp(Math.round(r.h) || 1, 1, H);
  return { x: clamp(Math.round(r.x) || 0, 0, W - w), y: clamp(Math.round(r.y) || 0, 0, H - h), w, h };
}

/** Largest rectangle of `ratio` (w/h) centred on r's centre that fits in W × H; r itself when ratio is null. */
export function fitRatio(r: Rect, ratio: number | null, W: number, H: number): Rect {
  if (!ratio) return clampRect(r, W, H);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  let w = r.w, h = w / ratio;
  if (h > r.h) { h = r.h; w = h * ratio; }
  const k = Math.min(1, W / w, H / h);
  w *= k; h *= k;
  return whole({ x: clamp(cx - w / 2, 0, W - w), y: clamp(cy - h / 2, 0, H - h), w, h });
}

/**
 * New rectangle after dragging `handle` by (dx, dy) image pixels from `start`.
 * Edges stay inside the image; with a ratio, the opposite side/corner stays put and the
 * rectangle shrinks if it would leave the image.
 */
export function dragRect(start: Rect, handle: Handle, dx: number, dy: number, W: number, H: number, ratio: number | null): Rect {
  if (handle === 'move') return whole({ ...start, x: clamp(start.x + dx, 0, W - start.w), y: clamp(start.y + dy, 0, H - start.h) });
  let l = start.x, t = start.y, r = start.x + start.w, b = start.y + start.h;
  if (handle.includes('w')) l = clamp(l + dx, 0, r - 1);
  if (handle.includes('e')) r = clamp(r + dx, l + 1, W);
  if (handle.includes('n')) t = clamp(t + dy, 0, b - 1);
  if (handle.includes('s')) b = clamp(b + dy, t + 1, H);
  if (!ratio) return whole({ x: l, y: t, w: r - l, h: b - t });

  // Direction from the fixed anchor: +1 grows right/down, -1 left/up, 0 centred on the start.
  const sx = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0;
  const sy = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0;
  const ax = sx === 1 ? l : sx === -1 ? r : start.x + start.w / 2;
  const ay = sy === 1 ? t : sy === -1 ? b : start.y + start.h / 2;
  let w = r - l, h = b - t;
  if (sx !== 0 && (sy === 0 || w / ratio >= h)) h = w / ratio; else w = h * ratio;
  const maxW = sx === 1 ? W - ax : sx === -1 ? ax : 2 * Math.min(ax, W - ax);
  const maxH = sy === 1 ? H - ay : sy === -1 ? ay : 2 * Math.min(ay, H - ay);
  const k = Math.min(1, maxW / w, maxH / h);
  w *= k; h *= k;
  const x = sx === 1 ? ax : sx === -1 ? ax - w : ax - w / 2;
  const y = sy === 1 ? ay : sy === -1 ? ay - h : ay - h / 2;
  return whole({ x, y, w, h });
}

/** Typed width or height with a locked ratio: the other side follows, then it's kept inside. */
export function setSide(r: Rect, side: 'w' | 'h', value: number, ratio: number | null, W: number, H: number): Rect {
  if (!Number.isFinite(value) || value < 1) return r;
  let w = side === 'w' ? value : r.w, h = side === 'h' ? value : r.h;
  if (ratio) { if (side === 'w') h = w / ratio; else w = h * ratio; }
  if (ratio && (w > W || h > H)) { const k = Math.min(W / w, H / h); w *= k; h *= k; }
  return clampRect({ x: r.x, y: r.y, w, h }, W, H);
}
