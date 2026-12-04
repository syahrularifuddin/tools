import { describe, expect, it } from 'vitest';
import { parsePageRange, stepZoom, fitScale, pixelSize, pageFileName } from './logic';

describe('parsePageRange', () => {
  const ok = (s: string, n: number) => parsePageRange(s, n).pages;
  it('empty and "all" select every page', () => {
    expect(ok('', 3)).toEqual([1, 2, 3]);
    expect(ok(' all ', 2)).toEqual([1, 2]);
  });
  it('singles, ranges and open ends', () => {
    expect(ok('1-3, 5', 6)).toEqual([1, 2, 3, 5]);
    expect(ok('-2', 5)).toEqual([1, 2]);
    expect(ok('4-', 5)).toEqual([4, 5]);
    expect(ok('2 – 3', 5)).toEqual([2, 3]);
  });
  it('reversed ranges run backwards, duplicates are dropped', () => {
    expect(ok('3-1', 3)).toEqual([3, 2, 1]);
    expect(ok('1,1,2,1-2', 3)).toEqual([1, 2]);
  });
  it('odd and even', () => {
    expect(ok('odd', 5)).toEqual([1, 3, 5]);
    expect(ok('even', 5)).toEqual([2, 4]);
  });
  it('rejects out-of-range pages and junk', () => {
    expect(parsePageRange('0', 3).error).toMatch(/Page 0/);
    expect(parsePageRange('2-9', 3).error).toMatch(/3 pages/);
    expect(parsePageRange('1, abc', 3).error).toMatch(/abc/);
    expect(parsePageRange('-', 3).error).toBeTruthy();
    expect(parsePageRange(',,', 3).error).toMatch(/at least one/);
    expect(parsePageRange('1', 0).error).toBeTruthy();
    expect(parsePageRange('1', 1).error).toBeNull();
  });
});

describe('zoom and sizes', () => {
  it('steps through presets and clamps', () => {
    expect(stepZoom(1, 1)).toBe(1.1);
    expect(stepZoom(1, -1)).toBe(0.9);
    expect(stepZoom(1.2, 1)).toBe(1.25);
    expect(stepZoom(4, 1)).toBe(4);
    expect(stepZoom(0.25, -1)).toBe(0.25);
  });
  it('fits width or page', () => {
    expect(fitScale(595, 842, 1190, 500, 'width')).toBe(2);
    expect(fitScale(595, 842, 1190, 421, 'page')).toBe(0.5);
    expect(fitScale(0, 842, 100, 100, 'page')).toBe(1);
  });
  it('pixels at a DPI: A4 at 150 dpi is 1240 × 1753 (floored)', () => {
    expect(pixelSize(595.28, 841.89, 150)).toEqual({ width: 1240, height: 1753 });
    expect(pixelSize(612, 792, 72)).toEqual({ width: 612, height: 792 });
  });
  it('names page files with padding', () => {
    expect(pageFileName('report.PDF', 3, 12, 'png')).toBe('report-page-03.png');
    expect(pageFileName('a.pdf', 1, 1, 'jpg')).toBe('a-page-1.jpg');
    expect(pageFileName('.pdf', 7, 500, 'webp')).toBe('document-page-007.webp');
  });
});

import { joinTextItems, findMatches, matchSpans } from './logic';

describe('search', () => {
  const items = [{ str: 'Invoice ', hasEOL: false }, { str: 'number', hasEOL: true }, { str: 'INV-0042' }];
  it('joins items with line breaks after EOL items', () => {
    const j = joinTextItems(items);
    expect(j.text).toBe('Invoice number\nINV-0042');
    expect(j.starts).toEqual([0, 8, 15]);
  });
  it('finds case-insensitive matches on every page, without overlaps', () => {
    expect(findMatches(['aaa', 'xAa'], 'aa')).toEqual([{ page: 1, start: 0, end: 2 }, { page: 2, start: 1, end: 3 }]);
    expect(findMatches(['abc'], '  ')).toEqual([]);
    expect(findMatches(['İstanbul Ankara'], 'ankara')).toEqual([{ page: 1, start: 9, end: 15 }]);
    expect(findMatches(['a a a'], 'a', 2)).toHaveLength(2);
  });
  it('maps a match onto the items it covers', () => {
    const { starts } = joinTextItems(items);
    expect(matchSpans(items, starts, 4, 11)).toEqual([{ item: 0, from: 0.5, to: 1 }, { item: 1, from: 0, to: 0.5 }]);
    expect(matchSpans(items, starts, 15, 18)).toEqual([{ item: 2, from: 0, to: 3 / 8 }]);
  });
});
