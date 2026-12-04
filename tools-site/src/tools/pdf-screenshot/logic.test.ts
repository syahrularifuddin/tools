import { describe, expect, it } from 'vitest';
import { clampRegion, rectFrom, cropPixels, isWholePage } from './logic';

describe('clampRegion', () => {
  it('empty parts mean "to the edge"', () => {
    expect(clampRegion({}, 595, 842)).toEqual({ x: 0, y: 0, w: 595, h: 842 });
    expect(clampRegion({ x: 100, y: NaN }, 595, 842)).toEqual({ x: 100, y: 0, w: 495, h: 842 });
  });
  it('keeps the region on the page and at least 1 pt', () => {
    expect(clampRegion({ x: -10, y: 900, w: 0, h: 50 }, 595, 842)).toEqual({ x: 0, y: 841, w: 1, h: 1 });
    expect(clampRegion({ x: 500, y: 0, w: 200, h: 10 }, 595, 842)).toEqual({ x: 500, y: 0, w: 95, h: 10 });
  });
});

describe('rectFrom and cropPixels', () => {
  it('normalises a drag in any direction', () => {
    expect(rectFrom(50, 80, 10, 20)).toEqual({ x: 10, y: 20, w: 40, h: 60 });
  });
  it('maps points to pixels at 150 dpi and stays inside the canvas', () => {
    const s = 150 / 72;
    expect(cropPixels({ x: 72, y: 72, w: 144, h: 36 }, s, 1239, 1754)).toEqual({ x: 150, y: 150, w: 300, h: 75 });
    expect(cropPixels({ x: 0, y: 0, w: 595, h: 842 }, s, 1239, 1754)).toEqual({ x: 0, y: 0, w: 1239, h: 1754 });
    expect(cropPixels({ x: 594.9, y: 0, w: 0.01, h: 1 }, 1, 595, 842)).toEqual({ x: 594, y: 0, w: 1, h: 1 });
  });
  it('detects the whole page', () => {
    expect(isWholePage({ x: 0, y: 0, w: 595, h: 842 }, 595, 842)).toBe(true);
    expect(isWholePage({ x: 1, y: 0, w: 594, h: 842 }, 595, 842)).toBe(false);
  });
});
