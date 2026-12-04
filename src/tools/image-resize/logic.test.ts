import { describe, it, expect } from 'vitest';
import { planResize, validateResize, type ResizeInput } from './logic';

const r = (o: Partial<ResizeInput>): ResizeInput => ({ mode: 'fit', width: NaN, height: NaN, percent: 100, noEnlarge: false, ...o });

describe('planResize', () => {
  it('fit inside a box keeps the ratio', () => {
    expect(planResize(4000, 3000, r({ width: 1280, height: 1280 }))).toEqual({ width: 1280, height: 960, crop: null });
    expect(planResize(3000, 4000, r({ width: 1280, height: 1280 }))).toEqual({ width: 960, height: 1280, crop: null });
    expect(planResize(96, 64, r({ width: 48 }))).toEqual({ width: 48, height: 32, crop: null });
    expect(planResize(96, 64, r({ height: 16 }))).toEqual({ width: 24, height: 16, crop: null });
  });
  it('fill covers the box and crops the centre', () => {
    expect(planResize(4000, 3000, r({ mode: 'fill', width: 1000, height: 1000 }))).toEqual({ width: 1000, height: 1000, crop: { x: 500, y: 0, w: 3000, h: 3000 } });
    expect(planResize(1000, 2000, r({ mode: 'fill', width: 160, height: 90 }))).toEqual({ width: 160, height: 90, crop: { x: 0, y: 718.75, w: 1000, h: 562.5 } });
  });
  it('stretch and percent', () => {
    expect(planResize(400, 300, r({ mode: 'stretch', width: 100, height: 100 }))).toEqual({ width: 100, height: 100, crop: null });
    expect(planResize(401, 301, r({ mode: 'percent', percent: 50 }))).toEqual({ width: 201, height: 151, crop: null });
    expect(planResize(3, 3, r({ mode: 'percent', percent: 1 }))).toEqual({ width: 1, height: 1, crop: null });
  });
  it('"don\'t enlarge" caps at the original size, keeping the shape', () => {
    expect(planResize(96, 64, r({ width: 800, height: 800, noEnlarge: true }))).toEqual({ width: 96, height: 64, crop: null });
    expect(planResize(100, 100, r({ mode: 'stretch', width: 200, height: 50, noEnlarge: true }))).toEqual({ width: 100, height: 25, crop: null });
    expect(planResize(100, 100, r({ mode: 'percent', percent: 300, noEnlarge: true })).width).toBe(100);
  });
});

describe('planResize limits', () => {
  it('rejects results over 16384 px per side or 50 megapixels', () => {
    expect(() => planResize(8000, 6000, r({ mode: 'percent', percent: 500 }))).toThrow('40000 × 30000');
    expect(() => planResize(100, 10000, r({ width: 16000 }))).toThrow('per side');
    expect(() => planResize(8000, 8000, r({ mode: 'stretch', width: 8000, height: 8000 }))).toThrow('megapixels');
    expect(planResize(8000, 6000, r({ mode: 'percent', percent: 500, noEnlarge: true }))).toEqual({ width: 8000, height: 6000, crop: null });
  });
});

describe('validateResize', () => {
  it('needs the right fields per mode', () => {
    expect(validateResize(r({}))).toMatch(/width, a height/);
    expect(validateResize(r({ width: 10 }))).toBeNull();
    expect(validateResize(r({ mode: 'fill', width: 10 }))).toMatch(/both/);
    expect(validateResize(r({ mode: 'stretch', width: 10, height: -1 }))).toMatch(/both/);
    expect(validateResize(r({ mode: 'percent', percent: 0 }))).toMatch(/scale/);
    expect(validateResize(r({ mode: 'percent', percent: NaN }))).toMatch(/scale/);
    expect(validateResize(r({ width: 20000 }))).toMatch(/16384/);
  });
});
