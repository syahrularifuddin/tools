// Redaction: boxes on an image are replaced so that no original pixel survives inside them.
// Solid: a flat fill. Pixelate: every cell becomes the average of the cell (cells are at least
// 8 image px and sized from the box, so a box holds only a few of them). Blur: the same cell
// averages, then blurred, so the blur never sees the original pixels either.
import { clipRect, clone, crop, paste, fillRect, mosaic, blur, type Img, type Rect } from '../image-effects/ops';

export type Mode = 'solid' | 'pixelate' | 'blur';
export interface Opts { mode: Mode; blocks: number; color: [number, number, number] }

/** Smallest cell, in image pixels. */
export const MIN_CELL = 8;

/** Cell size for a box: about `blocks` cells across its shorter side, never under MIN_CELL image px. */
export function cellSize(r: Rect, blocks: number, k = 1): number {
  return Math.max(MIN_CELL * k, Math.ceil(Math.min(r.w, r.h) / Math.max(1, Math.round(blocks) || 1)), 1);
}

/** Redact every box (in this image's pixels; `k` = this image's scale versus the original). */
export function redact(a: Img, boxes: Rect[], o: Opts, k = 1): Img {
  let out = a;
  for (const b of boxes) {
    const r = clipRect(b, a.width, a.height);
    if (!r) continue;
    if (o.mode === 'solid') { out = fillRect(out, r, [...o.color, 255]); continue; }
    const cell = cellSize(r, o.blocks, k);
    let part = mosaic(crop(out, r), Math.max(1, Math.round(r.w / cell)), Math.max(1, Math.round(r.h / cell)));
    if (o.mode === 'blur') part = blur(part, cell * 0.75);
    out = paste(out, part, r.x, r.y);
  }
  return out === a ? clone(a) : out; // never spread: ImageData's fields are getters
}

/** Scale boxes from image pixels to another size (the preview). */
export const scaleBoxes = (boxes: Rect[], k: number): Rect[] => boxes.map((b) => ({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k }));

/** A new box centred in the image: a third of each side, offset a little per existing box. */
export function newBox(W: number, H: number, count: number): Rect {
  const w = Math.max(1, Math.round(W / 3)), h = Math.max(1, Math.round(H / 3)), off = (count % 5) * Math.round(Math.min(W, H) / 20);
  return { x: Math.min(W - w, Math.round((W - w) / 2) + off), y: Math.min(H - h, Math.round((H - h) / 2) + off), w, h };
}

/** Box from two corner points (any drag direction), clipped to the image. */
export function fromPoints(x0: number, y0: number, x1: number, y1: number, W: number, H: number): Rect | null {
  return clipRect({ x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) }, W, H);
}
