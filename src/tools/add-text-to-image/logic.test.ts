import { describe, expect, it } from 'vitest';
import { ANCHORS, anchorPos, captionLayout, fitLines, place, textBlock, tilePositions } from './logic';

// Monospace stand-in: each character is half the font size wide.
const measure = (s: string, px: number) => s.length * px * 0.5;

describe('anchorPos', () => {
  it('places a 20 × 10 box at all nine positions of 100 × 50 with a 5 px margin', () => {
    const got = Object.fromEntries(ANCHORS.map((a) => [a.value, anchorPos(a.value, 100, 50, 20, 10, 5)]));
    expect(got).toEqual({
      tl: { x: 5, y: 5 }, tc: { x: 40, y: 5 }, tr: { x: 75, y: 5 },
      ml: { x: 5, y: 20 }, mc: { x: 40, y: 20 }, mr: { x: 75, y: 20 },
      bl: { x: 5, y: 35 }, bc: { x: 40, y: 35 }, br: { x: 75, y: 35 },
    });
  });
  it('falls back to the centre for an unknown anchor', () => {
    expect(anchorPos('zz', 100, 50, 20, 10, 0)).toEqual({ x: 40, y: 20 });
  });
  it('clamps fractions and treats junk safely', () => {
    expect(place(2, -1, 100, 100, 10, 10, 0)).toEqual({ x: 90, y: 0 });
    expect(place(NaN, 0.5, 100, 100, 10, 10, NaN)).toEqual({ x: 45, y: 45 });
  });
});

describe('textBlock', () => {
  it('wraps and measures', () => {
    const b = textBlock('aaaa bbbb cccc', 50, 10, measure); // 5 px per char → 10 chars per line
    expect(b.lines).toEqual(['aaaa bbbb', 'cccc']);
    expect([b.w, b.h, b.lineHeight]).toEqual([45, 24, 12]);
  });
  it('keeps explicit line breaks and gives nothing for blank text', () => {
    expect(textBlock('a\nb', 100, 10, measure).lines).toEqual(['a', 'b']);
    expect(textBlock('   ', 100, 10, measure)).toMatchObject({ lines: [], w: 0, h: 0 });
  });
});

describe('fitLines', () => {
  it('keeps the start size when it fits', () => {
    const b = fitLines('HELLO', 200, 100, measure, 40, 8);
    expect([b.size, b.lines]).toEqual([40, ['HELLO']]);
  });
  it('shrinks until the block fits the height and line limit', () => {
    const b = fitLines('one two three four five six seven eight', 100, 40, measure, 40, 8);
    expect(b.h).toBeLessThanOrEqual(40);
    expect(b.lines.length).toBeLessThanOrEqual(3);
    expect(b.size).toBeLessThan(40);
  });
  it('stops at the minimum size for huge text', () => {
    const b = fitLines('word '.repeat(500), 100, 20, measure, 40, 8);
    expect(b.size).toBe(8);
  });
  it('returns an empty block for empty text', () => {
    expect(fitLines('', 100, 20, measure, 40, 8)).toMatchObject({ lines: [], h: 0, size: 40 });
  });
});

describe('captionLayout', () => {
  it('grows the canvas by the text plus padding', () => {
    const c = captionLayout('aaaa bbbb cccc', 70, 64, 10, 10, measure); // 50 px for text → 2 lines of 13
    expect(c.block.lines).toEqual(['aaaa bbbb', 'cccc']);
    expect([c.barH, c.H]).toEqual([46, 110]);
  });
  it('adds no bar for an empty caption', () => {
    expect(captionLayout('', 96, 64, 10, 10, measure)).toMatchObject({ barH: 0, H: 64 });
  });
});

describe('tilePositions', () => {
  it('covers 100 × 100 with 20 × 10 tiles: 5 columns × 11 rows at 0°', () => {
    const t = tilePositions(100, 100, 20, 10, 0, 0);
    expect(t).toHaveLength(55);
    expect(new Set(t.map((p) => p.x))).toEqual(new Set([10, 30, 50, 70, 90]));
  });
  it('swaps rows and columns at 90°', () => {
    const t = tilePositions(100, 100, 20, 10, 0, 90);
    expect(t).toHaveLength(55);
    expect(new Set(t.map((p) => Math.round(p.y)))).toEqual(new Set([10, 30, 50, 70, 90]));
  });
  it('covers the corners at 45° and every tile overlaps the canvas', () => {
    const t = tilePositions(100, 100, 20, 10, 10, 45);
    expect(t.length).toBeGreaterThan(10);
    expect(t.every((p) => p.x > -25 && p.x < 125 && p.y > -25 && p.y < 125)).toBe(true);
  });
  it('a gap spreads tiles out', () => {
    expect(tilePositions(100, 100, 20, 10, 20, 0).length).toBeLessThan(55);
  });
  it('guards empty sizes and keeps tiny tiles bounded', () => {
    expect(tilePositions(0, 100, 20, 10, 0, 0)).toEqual([]);
    expect(tilePositions(100, 100, 0, 10, 0, 0)).toEqual([]);
    expect(tilePositions(10000, 10000, 0.01, 0.01, 0, 0).length).toBeLessThan(100_000);
  });
});
