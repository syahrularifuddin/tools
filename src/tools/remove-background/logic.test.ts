import { describe, expect, it } from 'vitest';
import { alphaBounds, chromaDistance, cropRgba, hexToRgb, inkAlpha, keep, removeBackground, rgbDistance, rgbToHex, validateSize, type Opts } from './logic';

const base: Opts = { mode: 'flood', color: [255, 255, 255], tolerance: 10, feather: 0, contiguous: true, spill: true, threshold: 180, softness: 0, ink: 'original', crop: false };

/** Build an RGBA image from rows of [r,g,b] triples (alpha 255). */
function img(rows: [number, number, number][][]) {
  const h = rows.length, w = rows[0].length;
  const px = new Uint8ClampedArray(w * h * 4);
  rows.flat().forEach((c, i) => px.set([...c, 255], i * 4));
  return { px, w, h };
}
const alphas = (px: Uint8ClampedArray) => [...px].filter((_, i) => i % 4 === 3);
const W: [number, number, number] = [255, 255, 255], K: [number, number, number] = [0, 0, 0];

describe('colour helpers', () => {
  it('parses and prints hex', () => {
    expect(hexToRgb('#00b140')).toEqual([0, 177, 64]);
    expect(hexToRgb('fff')).toEqual([255, 255, 255]);
    expect(hexToRgb('#12345')).toBeNull();
    expect(hexToRgb('red')).toBeNull();
    expect(rgbToHex([0, 177, 64])).toBe('#00b140');
  });
  it('scales RGB distance to 0–100', () => {
    expect(rgbDistance([0, 0, 0], 0, 0, 0)).toBe(0);
    expect(rgbDistance([0, 0, 0], 255, 255, 255)).toBeCloseTo(100, 10);
    // pure red vs black: 255 / (255·√3) = 57.735 %
    expect(rgbDistance([0, 0, 0], 255, 0, 0)).toBeCloseTo(57.735, 3);
  });
  it('chroma distance ignores brightness of greys', () => {
    expect(chromaDistance([0, 0, 0], 255, 255, 255)).toBeCloseTo(0, 6);
    expect(chromaDistance([0, 177, 64], 0, 177, 64)).toBe(0);
    expect(chromaDistance([0, 177, 64], 17, 24, 39)).toBeGreaterThan(40);
  });
  it('ramps alpha across the feather', () => {
    expect(keep(5, 10, 0)).toBe(0);
    expect(keep(10, 10, 4)).toBe(0);
    expect(keep(12, 10, 4)).toBe(0.5);
    expect(keep(14, 10, 4)).toBe(1);
    expect(keep(11, 10, 0)).toBe(1);
    expect(inkAlpha(250, 180, 30)).toBe(0);
    expect(inkAlpha(165, 180, 30)).toBe(0.5);
    expect(inkAlpha(100, 180, 30)).toBe(1);
    expect(inkAlpha(179, 180, 0)).toBe(1);
  });
  it('validates size', () => {
    expect(validateSize(0, 10)).toMatch(/no pixels/);
    expect(validateSize(10000, 6000)).toMatch(/50/);
    expect(validateSize(100, 100)).toBeNull();
  });
});

describe('flood removal', () => {
  // White frame with a white hole inside a black ring: only the outer white is connected to the edge.
  const ring = img([
    [W, W, W, W, W],
    [W, K, K, K, W],
    [W, K, W, K, W],
    [W, K, K, K, W],
    [W, W, W, W, W],
  ]);
  it('removes only edge-connected background when contiguous', () => {
    const r = removeBackground(ring.px, 5, 5, base);
    const a = alphas(r.data);
    expect(r.transparent).toBe(16);
    expect(a[12]).toBe(255); // the enclosed white centre stays
    expect(a[6]).toBe(255);
    expect(a[0]).toBe(0);
  });
  it('removes every matching pixel when not contiguous', () => {
    const r = removeBackground(ring.px, 5, 5, { ...base, contiguous: false });
    expect(r.transparent).toBe(17);
    expect(alphas(r.data)[12]).toBe(0);
  });
  it('keeps colours outside the tolerance and leaves RGB untouched', () => {
    const near = img([[[250, 250, 250], [200, 200, 200]]]);
    const r = removeBackground(near.px, 2, 1, { ...base, tolerance: 5 });
    expect(alphas(r.data)).toEqual([0, 255]);
    expect([...r.data.slice(0, 3)]).toEqual([250, 250, 250]);
  });
  it('feathers partially matching pixels', () => {
    // distance of (230,230,230) from white = 25·√3 / (255·√3) = 9.80 %
    const p = img([[[230, 230, 230]]]);
    const r = removeBackground(p.px, 1, 1, { ...base, tolerance: 5, feather: 10 });
    expect(alphas(r.data)[0]).toBe(Math.round(255 * ((100 * 25 / 255) - 5) / 10));
  });
  it('multiplies existing alpha', () => {
    const p = new Uint8ClampedArray([0, 0, 0, 100]);
    expect(removeBackground(p, 1, 1, base).data[3]).toBe(100);
  });
  it('handles a 1×1 and an all-background image', () => {
    const all = img([[W, W], [W, W]]);
    expect(removeBackground(all.px, 2, 2, base).transparent).toBe(4);
  });
});

describe('chroma key', () => {
  const G: [number, number, number] = [0, 177, 64];
  it('keys out green and keeps dark and white subjects', () => {
    const p = img([[G, [17, 24, 39], W, [10, 150, 60]]]);
    const r = removeBackground(p.px, 4, 1, { ...base, mode: 'chroma', color: G, tolerance: 25, feather: 5 });
    expect(alphas(r.data)).toEqual([0, 255, 255, 0]);
  });
  it('suppresses green spill on kept pixels', () => {
    const p = img([[[120, 200, 110]]]);
    const on = removeBackground(p.px, 1, 1, { ...base, mode: 'chroma', color: G, tolerance: 5, feather: 0 });
    expect([...on.data]).toEqual([120, 120, 110, 255]);
    const off = removeBackground(p.px, 1, 1, { ...base, mode: 'chroma', color: G, tolerance: 5, feather: 0, spill: false });
    expect([...off.data]).toEqual([120, 200, 110, 255]);
  });
});

describe('signature', () => {
  const paper: [number, number, number] = [245, 245, 240], ink: [number, number, number] = [30, 40, 90];
  const sheet = img([
    [paper, paper, paper, paper],
    [paper, ink, ink, paper],
    [paper, paper, paper, paper],
  ]);
  it('keeps ink and clears paper', () => {
    const r = removeBackground(sheet.px, 4, 3, { ...base, mode: 'signature' });
    expect(r.transparent).toBe(10);
    expect([...r.data.slice(20, 24)]).toEqual([30, 40, 90, 255]);
  });
  it('recolours ink', () => {
    const r = removeBackground(sheet.px, 4, 3, { ...base, mode: 'signature', ink: 'black' });
    expect([...r.data.slice(20, 24)]).toEqual([0, 0, 0, 255]);
  });
  it('crops to the ink with padding clamped to the image', () => {
    const r = removeBackground(sheet.px, 4, 3, { ...base, mode: 'signature', crop: true });
    expect([r.width, r.height]).toEqual([4, 3]); // padding 8 reaches every edge
    const big = new Uint8ClampedArray(40 * 40 * 4).fill(250);
    big.set([0, 0, 0, 255], (20 * 40 + 20) * 4);
    const c = removeBackground(big, 40, 40, { ...base, mode: 'signature', crop: true });
    expect([c.width, c.height]).toEqual([17, 17]);
    expect(c.transparent).toBe(17 * 17 - 1);
  });
  it('keeps size when nothing is left', () => {
    const blank = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    const r = removeBackground(blank, 4, 4, { ...base, mode: 'signature', crop: true });
    expect([r.width, r.height, r.transparent]).toEqual([4, 4, 16]);
  });
});

describe('bounds and crop', () => {
  it('finds the alpha box', () => {
    const px = new Uint8ClampedArray(5 * 4 * 4);
    px[(1 * 5 + 2) * 4 + 3] = 255;
    px[(2 * 5 + 3) * 4 + 3] = 9;
    expect(alphaBounds(px, 5, 4)).toEqual({ x: 2, y: 1, w: 2, h: 2 });
    expect(alphaBounds(new Uint8ClampedArray(16), 2, 2)).toBeNull();
    const c = cropRgba(px, 5, { x: 2, y: 1, w: 2, h: 2 });
    expect(alphas(c.data)).toEqual([255, 0, 0, 9]);
  });
});
