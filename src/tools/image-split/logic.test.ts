import { describe, expect, it } from 'vitest';
import { describeTiles, splitGrid, tileName, validateSplit } from './logic';

describe('splitGrid', () => {
  it('splits evenly', () => {
    const t = splitGrid(90, 60, 2, 3);
    expect(t).toHaveLength(6);
    expect(t[0]).toEqual({ row: 1, col: 1, x: 0, y: 0, w: 30, h: 30 });
    expect(t[5]).toEqual({ row: 2, col: 3, x: 60, y: 30, w: 30, h: 30 });
  });
  it('rounds boundaries so tiles cover every pixel once', () => {
    const t = splitGrid(96, 64, 3, 3);
    expect(t.slice(0, 3).map((x) => x.w)).toEqual([32, 32, 32]);
    expect([t[0].h, t[3].h, t[6].h]).toEqual([21, 22, 21]);
    expect(t.reduce((a, x) => a + x.w * x.h, 0)).toBe(96 * 64);
    expect(t[8].x + t[8].w).toBe(96);
    expect(t[8].y + t[8].h).toBe(64);
  });
  it('one tile is the whole image; one pixel per tile works', () => {
    expect(splitGrid(5, 7, 1, 1)).toEqual([{ row: 1, col: 1, x: 0, y: 0, w: 5, h: 7 }]);
    expect(splitGrid(3, 1, 1, 3).map((x) => x.w)).toEqual([1, 1, 1]);
  });
});

describe('validateSplit', () => {
  it('accepts sensible grids and rejects junk', () => {
    expect(validateSplit(96, 64, 3, 3)).toBeNull();
    expect(validateSplit(96, 64, 0, 3)).toMatch(/Rows/);
    expect(validateSplit(96, 64, 2, 21)).toMatch(/Columns/);
    expect(validateSplit(96, 64, NaN, 2)).toMatch(/Rows/);
    expect(validateSplit(96, 64, 1.5, 2)).toMatch(/whole/);
    expect(validateSplit(10, 4, 5, 2)).toBe("Rows can't exceed the image's height (4 px).");
  });
});

describe('describeTiles and names', () => {
  it('summarises', () => {
    expect(describeTiles(splitGrid(90, 60, 2, 3))).toBe('6 tiles · 30 × 30 px each');
    expect(describeTiles(splitGrid(96, 64, 3, 3))).toBe('9 tiles · up to 32 × 22 px');
    expect(describeTiles(splitGrid(5, 7, 1, 1))).toBe('1 tile · 5 × 7 px');
    expect(describeTiles([])).toBe('');
    expect(tileName('photo', { row: 2, col: 3 }, 'jpg')).toBe('photo-r2-c3.jpg');
  });
});
