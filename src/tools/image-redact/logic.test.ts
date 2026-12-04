import { describe, it, expect } from 'vitest';
import { redact, cellSize, newBox, fromPoints, scaleBoxes, MIN_CELL, type Opts } from './logic';
import type { Img } from '../image-effects/ops';

/** 64 × 32 checkerboard of 1 px black/white: every source pixel is 0 or 255. */
function checker(w = 64, h = 32): Img {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = (x + y) % 2 ? 255 : 0;
    data.set([v, v, v, 255], (y * w + x) * 4);
  }
  return { data, width: w, height: h };
}
/** Every pixel different: a unique colour per position. */
function unique(w = 40, h = 40): Img {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([i & 255, (i >> 8) & 255, (i * 7) & 255, 255], i * 4);
  return { data, width: w, height: h };
}
const at = (a: Img, x: number, y: number) => [...a.data.subarray((y * a.width + x) * 4, (y * a.width + x) * 4 + 4)];
const box = { x: 8, y: 4, w: 32, h: 16 };
const o = (mode: Opts['mode'], blocks = 4): Opts => ({ mode, blocks, color: [12, 34, 56] });

describe('redact', () => {
  it('solid: every pixel in the box is the fill, outside untouched', () => {
    const a = checker(), r = redact(a, [box], o('solid'));
    for (let y = 4; y < 20; y++) for (let x = 8; x < 40; x++) expect(at(r, x, y)).toEqual([12, 34, 56, 255]);
    expect(at(r, 7, 4)).toEqual(at(a, 7, 4));
    expect(at(r, 40, 19)).toEqual(at(a, 40, 19));
  });

  it('pixelate: no source value survives in the box (checkerboard → greys only)', () => {
    const r = redact(checker(), [box], o('pixelate'));
    for (let y = 4; y < 20; y++) for (let x = 8; x < 40; x++) {
      const v = at(r, x, y)[0];
      expect(v).not.toBe(0);
      expect(v).not.toBe(255);
    }
  });

  it('pixelate: each cell is one flat colour, and cells are at least MIN_CELL px', () => {
    const a = unique(), b = { x: 0, y: 0, w: 40, h: 40 }, r = redact(a, [b], o('pixelate', 4));
    expect(cellSize(b, 4)).toBe(10);
    const distinct = new Set<string>();
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) distinct.add(at(r, x, y).join());
    expect(distinct.size).toBeLessThanOrEqual(16); // 4 × 4 cells for 1,600 unique source pixels
    expect(at(r, 0, 0)).toEqual(at(r, 9, 9));
    // a thin box still gets MIN_CELL cells, not 1 px slivers
    expect(cellSize({ x: 0, y: 0, w: 100, h: 3 }, 10)).toBe(MIN_CELL);
  });

  it('blur: built from cell averages, so no source pixel value is copied (checkerboard)', () => {
    const r = redact(checker(), [box], o('blur'));
    for (let y = 4; y < 20; y++) for (let x = 8; x < 40; x++) {
      const v = at(r, x, y)[0];
      expect(v > 0 && v < 255).toBe(true);
    }
  });

  it('no pixel in the box equals the original pixel at that spot (unique-colour image)', () => {
    const a = unique();
    for (const mode of ['pixelate', 'blur'] as const) {
      const r = redact(a, [{ x: 5, y: 5, w: 30, h: 30 }], o(mode, 3));
      let same = 0;
      for (let y = 5; y < 35; y++) for (let x = 5; x < 35; x++) if (at(r, x, y).join() === at(a, x, y).join()) same++;
      expect(same).toBeLessThan(10); // a cell average can match a pixel by coincidence, rarely
    }
  });

  it('boxes outside the image are ignored; input untouched; result is a copy', () => {
    const a = checker(), before = [...a.data];
    const r = redact(a, [{ x: 100, y: 100, w: 5, h: 5 }], o('solid'));
    expect([...r.data]).toEqual(before);
    expect(r.data).not.toBe(a.data);
    redact(a, [box], o('blur'));
    expect([...a.data]).toEqual(before);
  });

  it('preview scale: the same box at half size gives the same look', () => {
    expect(cellSize({ x: 0, y: 0, w: 20, h: 20 }, 4, 0.5)).toBe(5); // max(8 × 0.5, 20 / 4)
    expect(cellSize({ x: 0, y: 0, w: 20, h: 20 }, 10, 0.5)).toBe(4);
    expect(scaleBoxes([{ x: 10, y: 20, w: 30, h: 40 }], 0.5)).toEqual([{ x: 5, y: 10, w: 15, h: 20 }]);
  });
});

describe('box helpers', () => {
  it('newBox is a centred third, offset per box, inside the image', () => {
    expect(newBox(300, 150, 0)).toEqual({ x: 100, y: 50, w: 100, h: 50 });
    const b = newBox(300, 150, 4);
    expect(b.x + b.w).toBeLessThanOrEqual(300);
    expect(b.y + b.h).toBeLessThanOrEqual(150);
  });
  it('fromPoints works in any drag direction and clips', () => {
    expect(fromPoints(50, 40, 10, 10, 100, 100)).toEqual({ x: 10, y: 10, w: 40, h: 30 });
    expect(fromPoints(-10, -10, 20, 500, 100, 100)).toEqual({ x: 0, y: 0, w: 20, h: 100 });
    expect(fromPoints(5, 5, 5, 9, 100, 100)).toBeNull();
  });
});
