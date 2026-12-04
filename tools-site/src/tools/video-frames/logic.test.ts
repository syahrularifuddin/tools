import { describe, expect, it } from 'vitest';
import { frameName, frameTimes, sheetLayout, MAX_FRAMES } from './logic';

describe('frameTimes', () => {
  it('every N seconds from 0, inside the video', () => {
    expect(frameTimes(10, 'every', { every: 2.5 })).toEqual({ times: [0, 2.5, 5, 7.5], capped: false });
    expect(frameTimes(10.001, 'every', { every: 2.5 })).toEqual({ times: [0, 2.5, 5, 7.5, 10], capped: false });
    expect(frameTimes(2, 'every', { every: 0.5 })).toEqual({ times: [0, 0.5, 1, 1.5], capped: false });
    expect(frameTimes(1, 'every', { every: 5 })).toEqual({ times: [0], capped: false });
  });
  it('caps long lists', () => {
    const r = frameTimes(3600, 'every', { every: 1 });
    expect(r).toMatchObject({ capped: true });
    if ('times' in r) expect(r.times).toHaveLength(MAX_FRAMES);
  });
  it('n frames from the middles of equal slices', () => {
    expect(frameTimes(12, 'count', { count: 4 })).toEqual({ times: [1.5, 4.5, 7.5, 10.5], capped: false });
    expect(frameTimes(2, 'count', { count: 1 })).toEqual({ times: [1], capped: false });
  });
  it('typed times, sorted and de-duplicated', () => {
    expect(frameTimes(90, 'at', { at: '1:00, 5\n12.5;5 0:05' })).toEqual({ times: [5, 12.5, 60], capped: false });
    expect(frameTimes(10, 'at', { at: '10' })).toEqual({ times: [9.999], capped: false });
  });
  it('rejects bad input', () => {
    expect(frameTimes(0, 'count', { count: 3 })).toHaveProperty('error');
    expect(frameTimes(NaN, 'count', { count: 3 })).toHaveProperty('error');
    expect(frameTimes(10, 'every', { every: 0 })).toHaveProperty('error');
    expect(frameTimes(10, 'every', { every: NaN })).toHaveProperty('error');
    expect(frameTimes(10, 'count', { count: 2.5 })).toHaveProperty('error');
    expect(frameTimes(10, 'count', { count: MAX_FRAMES + 1 })).toHaveProperty('error');
    expect(frameTimes(10, 'at', { at: '' })).toHaveProperty('error');
    expect(frameTimes(10, 'at', { at: '3, abc' })).toEqual({ error: 'Times: “abc” isn’t a time. Use seconds or m:ss.' });
    expect(frameTimes(10, 'at', { at: '11' })).toHaveProperty('error');
  });
});

describe('frameName', () => {
  it('numbers and stamps frames', () => {
    expect(frameName('trip.webm', 6, 12.5, 'png')).toBe('trip-007-12.50s.png');
    expect(frameName('a.b.mp4', 0, 0, 'jpg')).toBe('a.b-001-0.00s.jpg');
  });
});

describe('sheetLayout', () => {
  it('lays out a 4 × 3 grid of 16:9 thumbnails with a header', () => {
    const s = sheetLayout(12, 4, 1920, 1080, 320, { gap: 8, header: 40 });
    expect(s).toMatchObject({ width: 4 * 320 + 5 * 8, height: 40 + 3 * 180 + 4 * 8, cols: 4, rows: 3, cellW: 320, cellH: 180 });
    if ('cells' in s) {
      expect(s.cells[0]).toEqual({ x: 8, y: 48 });
      expect(s.cells[5]).toEqual({ x: 8 + 328, y: 48 + 188 });
      expect(s.cells[11]).toEqual({ x: 8 + 3 * 328, y: 48 + 2 * 188 });
    }
  });
  it('uses fewer columns than asked when there are fewer frames; last row may be partial', () => {
    expect(sheetLayout(3, 5, 160, 120, 100)).toMatchObject({ cols: 3, rows: 1, cellH: 75, width: 3 * 100 + 4 * 8 });
    expect(sheetLayout(7, 3, 160, 120, 100)).toMatchObject({ rows: 3 });
  });
  it('rejects bad or oversized sheets', () => {
    expect(sheetLayout(0, 4, 160, 120, 100)).toHaveProperty('error');
    expect(sheetLayout(4, 0, 160, 120, 100)).toHaveProperty('error');
    expect(sheetLayout(4, 4, 0, 120, 100)).toHaveProperty('error');
    expect(sheetLayout(4, 4, 160, 120, 10)).toHaveProperty('error');
    expect(sheetLayout(200, 20, 1080, 1920, 1920)).toHaveProperty('error');
  });
});
