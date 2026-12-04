// Grid split maths: cut a w × h image into rows × cols tiles on whole-pixel boundaries. Pure.
import type { Rect } from '../image-resize/logic';

export const MAX_SPLIT = 20;
export interface Tile extends Rect { row: number; col: number }

/** Short message for an unusable grid, or null. */
export function validateSplit(w: number, h: number, rows: number, cols: number): string | null {
  for (const [n, name, side] of [[rows, 'Rows', h], [cols, 'Columns', w]] as const) {
    if (!Number.isInteger(n) || n < 1 || n > MAX_SPLIT) return `${name} must be a whole number from 1 to ${MAX_SPLIT}.`;
    if (n > side) return `${name} can't exceed the image's ${name === 'Rows' ? 'height' : 'width'} (${side} px).`;
  }
  return null;
}

/** Edge i of n parts over `len` pixels: round(i × len / n), so parts differ by at most 1 px. */
const edge = (i: number, n: number, len: number) => Math.round((i * len) / n);

/** Tiles in reading order (row by row). Row and column numbers start at 1. */
export function splitGrid(w: number, h: number, rows: number, cols: number): Tile[] {
  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) {
    const y = edge(r, rows, h), y2 = edge(r + 1, rows, h);
    for (let c = 0; c < cols; c++) {
      const x = edge(c, cols, w), x2 = edge(c + 1, cols, w);
      tiles.push({ row: r + 1, col: c + 1, x, y, w: x2 - x, h: y2 - y });
    }
  }
  return tiles;
}

/** "9 tiles · 32 × 21 px each", or "up to 32 × 22 px" when the division isn't exact. */
export function describeTiles(tiles: Rect[]): string {
  if (!tiles.length) return '';
  const maxW = Math.max(...tiles.map((t) => t.w)), maxH = Math.max(...tiles.map((t) => t.h));
  const even = tiles.every((t) => t.w === maxW && t.h === maxH);
  const n = tiles.length;
  return `${n} ${n === 1 ? 'tile' : 'tiles'} · ${even ? '' : 'up to '}${maxW} × ${maxH} px${even && n > 1 ? ' each' : ''}`;
}

/** "photo-r2-c3.png" */
export const tileName = (base: string, t: { row: number; col: number }, ext: string) => `${base}-r${t.row}-c${t.col}.${ext}`;
