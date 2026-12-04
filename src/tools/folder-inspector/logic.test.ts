import { describe, expect, it } from 'vitest';
import { TOP, groupKey, groupSizes, kindOf, largest, squarify, topGroups, type Item } from './logic';

const items: Item[] = [
  { path: 'Photos/a.JPG', size: 300 },
  { path: 'Photos/2024/b.png', size: 200 },
  { path: 'Photos/2024/clip.mp4', size: 1000 },
  { path: 'Photos/docs/readme', size: 5 },
  { path: 'Photos/docs/notes.md', size: 50 },
];

describe('kinds and keys', () => {
  it('kindOf by extension, case-insensitive', () => {
    expect(kindOf('a.JPG')).toBe('Images');
    expect(kindOf('x/y/movie.MKV')).toBe('Video');
    expect(kindOf('song.flac')).toBe('Audio');
    expect(kindOf('book.xlsx')).toBe('Spreadsheets');
    expect(kindOf('src/app.ts')).toBe('Code');
    expect(kindOf('Makefile')).toBe('Other');
    expect(kindOf('weird.')).toBe('Other');
  });

  it('groupKey', () => {
    expect(groupKey(items[0], 'folder')).toBe(TOP);
    expect(groupKey(items[1], 'folder')).toBe('2024/');
    expect(groupKey({ path: 'loose.txt', size: 1 }, 'folder')).toBe(TOP);
    expect(groupKey(items[3], 'ext')).toBe('(no extension)');
    expect(groupKey(items[0], 'ext')).toBe('.jpg');
    expect(groupKey(items[2], 'type')).toBe('Video');
  });
});

describe('grouping', () => {
  it('groupSizes sums bytes and counts, biggest first', () => {
    expect(groupSizes(items, 'folder')).toEqual([
      { key: '2024/', bytes: 1200, count: 2 },
      { key: TOP, bytes: 300, count: 1 },
      { key: 'docs/', bytes: 55, count: 2 },
    ]);
    expect(groupSizes(items, 'type').map((g) => [g.key, g.bytes])).toEqual([['Video', 1000], ['Images', 500], ['Documents', 50], ['Other', 5]]);
    expect(groupSizes([], 'ext')).toEqual([]);
  });

  it('topGroups folds the tail', () => {
    const g = groupSizes(items, 'type');
    expect(topGroups(g, 3)).toEqual([g[0], g[1], { key: 'Other (2)', bytes: 55, count: 2 }]);
    expect(topGroups(g, 10)).toBe(g);
  });

  it('largest', () => {
    expect(largest(items, 2).map((i) => i.path)).toEqual(['Photos/2024/clip.mp4', 'Photos/a.JPG']);
  });
});

describe('squarify', () => {
  const close = (r: { x: number; y: number; w: number; h: number }, e: number[]) => [r.x, r.y, r.w, r.h].forEach((v, i) => expect(v).toBeCloseTo(e[i], 3));

  it('matches the worked example of Bruls et al. (6,6,4,3,2,2,1 in 6×4)', () => {
    const r = squarify([6, 6, 4, 3, 2, 2, 1], 6, 4);
    close(r[0], [0, 0, 3, 2]);
    close(r[1], [0, 2, 3, 2]);
    close(r[2], [3, 0, 12 / 7, 7 / 3]);
    close(r[3], [3 + 12 / 7, 0, 9 / 7, 7 / 3]);
  });

  it('areas are proportional, inside the box and add up', () => {
    const vals = [50, 30, 10, 5, 3, 1, 1];
    const r = squarify(vals, 800, 400);
    const total = vals.reduce((a, b) => a + b);
    r.forEach((q, i) => {
      expect(q.w * q.h).toBeCloseTo((vals[i] / total) * 800 * 400, 3);
      expect(q.x).toBeGreaterThanOrEqual(-1e-9);
      expect(q.y).toBeGreaterThanOrEqual(-1e-9);
      expect(q.x + q.w).toBeLessThanOrEqual(800 + 1e-6);
      expect(q.y + q.h).toBeLessThanOrEqual(400 + 1e-6);
    });
  });

  it('edge cases: empty, zero values, zero box', () => {
    expect(squarify([], 10, 10)).toEqual([]);
    expect(squarify([0, 0], 10, 10)).toEqual([{ x: 0, y: 0, w: 0, h: 0 }, { x: 0, y: 0, w: 0, h: 0 }]);
    const r = squarify([5, 0], 10, 10);
    close(r[0], [0, 0, 10, 10]);
    expect(r[1].w * r[1].h).toBe(0);
    expect(squarify([1], 0, 10)[0].w).toBe(0);
  });
});
