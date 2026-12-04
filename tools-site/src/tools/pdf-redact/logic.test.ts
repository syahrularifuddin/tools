import { describe, expect, it } from 'vitest';
import { rectFromDrag, toPoints, toPixels, toPercent, validateBox, pagesWithBoxes, type Box } from './logic';

const A4 = { width: 595, height: 842 };

describe('redaction boxes', () => {
  it('normalises drags in any direction and clamps to the page', () => {
    expect(rectFromDrag(100, 200, 50, 150, A4)).toEqual({ x: 50, y: 150, w: 50, h: 50 });
    expect(rectFromDrag(-20, -20, 30, 40, A4)).toEqual({ x: 0, y: 0, w: 30, h: 40 });
    expect(rectFromDrag(590, 840, 700, 900, A4)).toEqual({ x: 590, y: 840, w: 5, h: 2 });
  });
  it('ignores clicks and slivers', () => {
    expect(rectFromDrag(10, 10, 10, 10, A4)).toBeNull();
    expect(rectFromDrag(10, 10, 100, 11, A4)).toBeNull();
  });
  it('maps pointer pixels to points', () => {
    expect(toPoints(297.5, 421, { width: 595, height: 842 }, A4)).toEqual({ x: 297.5, y: 421 });
    expect(toPoints(150, 50, { width: 300, height: 424.5 }, A4).x).toBeCloseTo(297.5, 6);
  });
  it('maps points to canvas pixels, rounding outwards', () => {
    // 150 dpi: scale 150/72
    const c = { width: 1239.58, height: 1754.17 };
    const r = toPixels({ x: 60, y: 82, w: 200, h: 24 }, A4, c);
    expect(r.x).toBe(124); // 60 × 2.0833 = 125.0 -> floor 124 (scale slightly under 2.0834)
    expect(r.x + r.w).toBeGreaterThanOrEqual(Math.ceil(260 * c.width / 595) - 0);
    expect(r.y + r.h).toBeGreaterThanOrEqual(106 * c.height / 842);
    expect(toPixels({ x: 0, y: 0, w: 595, h: 842 }, A4, { width: 1190, height: 1684 })).toEqual({ x: 0, y: 0, w: 1190, h: 1684 });
  });
  it('maps to CSS percentages', () => {
    expect(toPercent({ x: 59.5, y: 0, w: 297.5, h: 421 }, A4)).toEqual({ left: '10%', top: '0%', width: '50%', height: '50%' });
  });
  it('validates typed boxes', () => {
    expect(validateBox(0, 0, 595, 842, A4)).toBeNull();
    expect(validateBox(NaN, 0, 10, 10, A4)).toMatch(/numbers/);
    expect(validateBox(-1, 0, 10, 10, A4)).toMatch(/top-left/);
    expect(validateBox(0, 0, 1, 10, A4)).toMatch(/at least/);
    expect(validateBox(500, 0, 100, 10, A4)).toMatch(/fit the page/);
  });
  it('lists pages with boxes once, sorted', () => {
    const b = (page: number): Box => ({ id: page, page, x: 0, y: 0, w: 5, h: 5 });
    expect(pagesWithBoxes([b(3), b(1), b(3)])).toEqual([1, 3]);
    expect(pagesWithBoxes([])).toEqual([]);
  });
});
