import { describe, it, expect } from 'vitest';
import * as op from './ops';

/** Image from [r, g, b, a] pixels, row by row. */
const make = (w: number, h: number, px: number[][]): op.Img => ({ data: new Uint8ClampedArray(px.flat()), width: w, height: h });
const px = (a: op.Img, i: number) => [...a.data.subarray(i * 4, i * 4 + 4)];
const solid = (w: number, h: number, c: number[]) => make(w, h, Array.from({ length: w * h }, () => c));
const RED = [255, 0, 0, 255], GREEN = [0, 255, 0, 255], BLUE = [0, 0, 255, 255], WHITE = [255, 255, 255, 255], BLACK = [0, 0, 0, 255];
const one = (c: number[]) => make(1, 1, [c]);

describe('basics', () => {
  it('ops never modify their input', () => {
    const a = make(2, 1, [RED, [10, 20, 30, 40]]);
    const copy = [...a.data];
    for (const f of [op.invert, op.grayscale, op.sepia, (x: op.Img) => op.blur(x, 2), (x: op.Img) => op.pixelate(x, 2)]) f(a);
    expect([...a.data]).toEqual(copy);
  });
  it('img, crop, paste, fillRect, mix', () => {
    const a = make(3, 2, [RED, GREEN, BLUE, WHITE, BLACK, RED]);
    expect(op.img(2, 1, [1, 2, 3, 4]).data).toEqual(new Uint8ClampedArray([1, 2, 3, 4, 1, 2, 3, 4]));
    const c = op.crop(a, { x: 1, y: 0, w: 5, h: 5 });
    expect([c.width, c.height, px(c, 0), px(c, 3)]).toEqual([2, 2, GREEN, RED]);
    const p = op.paste(a, one(WHITE), 2, 1);
    expect(px(p, 5)).toEqual(WHITE);
    expect(px(op.paste(a, one(WHITE), 5, 5), 5)).toEqual(RED); // off-image paste does nothing
    const f = op.fillRect(a, { x: -1, y: -1, w: 2, h: 2 }, [9, 9, 9, 255]);
    expect([px(f, 0), px(f, 1)]).toEqual([[9, 9, 9, 255], GREEN]);
    expect(px(op.mix(one(BLACK), one(WHITE), 0.5), 0)).toEqual([128, 128, 128, 255]);
    expect(op.clipRect({ x: 5, y: 0, w: 2, h: 2 }, 3, 2)).toBeNull();
  });
  it('linear light round trip', () => {
    for (const v of [0, 1, 50, 128, 200, 255]) expect(op.fromLinear(op.toLinear(v))).toBe(v);
  });
});

describe('colour ops on known pixels', () => {
  it('grayscale uses Rec. 709 weights', () => {
    expect(px(op.grayscale(one(RED)), 0)).toEqual([54, 54, 54, 255]); // 0.2126 × 255 = 54.2
    expect(px(op.grayscale(one(GREEN)), 0)).toEqual([182, 182, 182, 255]);
    expect(px(op.grayscale(one([10, 20, 30, 77])), 0)[3]).toBe(77);
  });
  it('sepia: white clips to 255, 255, 239', () => {
    expect(px(op.sepia(one(WHITE)), 0)).toEqual([255, 255, 239, 255]);
    expect(px(op.sepia(one(BLACK)), 0)).toEqual(BLACK);
  });
  it('invert twice is identity', () => {
    const a = one([12, 200, 99, 50]);
    expect(px(op.invert(a), 0)).toEqual([243, 55, 156, 50]);
    expect(op.invert(op.invert(a)).data).toEqual(a.data);
  });
  it('brightness, contrast, saturation', () => {
    expect(px(op.brightness(one([100, 250, 0, 255]), 0.1), 0)).toEqual([126, 255, 26, 255]);
    expect(px(op.contrast(one([0, 255, 100, 255]), -1), 0)).toEqual([128, 128, 128, 255]);
    expect(px(op.contrast(one([100, 255, 0, 255]), 0.5), 0)).toEqual([73, 255, 0, 255]);
    expect(px(op.saturation(one([200, 100, 50, 255]), 0), 0)).toEqual([200, 100, 50, 255]);
    const g = px(op.saturation(one(RED), -1), 0);
    expect(g[0]).toBe(g[1]); expect(g[1]).toBe(g[2]);
  });
  it('gamma keeps the ends and lifts midtones', () => {
    const a = make(3, 1, [BLACK, [128, 128, 128, 255], WHITE]);
    const r = op.gamma(a, 2);
    expect(px(r, 0)).toEqual(BLACK);
    expect(px(r, 2)).toEqual(WHITE);
    expect(px(r, 1)[0]).toBe(Math.round(255 * Math.sqrt(128 / 255))); // 181
    expect(op.gamma(a, 1).data).toEqual(a.data);
  });
  it('exposure +1 stop doubles linear light', () => {
    expect(px(op.exposure(one([128, 0, 255, 255]), 1), 0)).toEqual([op.fromLinear(op.toLinear(128) * 2), 0, 255, 255]);
  });
  it('temperature and tint', () => {
    expect(px(op.temperature(one([100, 100, 100, 255]), 1), 0)).toEqual([140, 100, 60, 255]);
    expect(px(op.tint(one([100, 100, 100, 255]), -0.5), 0)).toEqual([100, 120, 100, 255]);
  });
  it('hue rotation: 0° is identity, greys stay grey, 360° ≈ identity', () => {
    const a = one([200, 50, 120, 255]);
    expect(op.hueRotate(a, 0).data).toEqual(a.data);
    expect(px(op.hueRotate(one([90, 90, 90, 255]), 123), 0)).toEqual([90, 90, 90, 255]);
    const r = px(op.hueRotate(a, 360), 0);
    r.forEach((v, i) => expect(Math.abs(v - a.data[i])).toBeLessThanOrEqual(1));
    const turned = px(op.hueRotate(one(RED), 120), 0); // red → mostly green
    expect(turned[1]).toBeGreaterThan(turned[0]);
  });
  it('colorize keeps lightness: black, white and a pure hue', () => {
    expect(px(op.colorize(one(BLACK), 200, 1), 0)).toEqual(BLACK);
    expect(px(op.colorize(one(WHITE), 200, 1), 0)).toEqual(WHITE);
    const mid = make(1, 1, [[128, 128, 128, 255]]); // l = 0.5, hue 0, sat 1 → pure red
    expect(px(op.colorize(mid, 0, 1), 0)).toEqual([255, 1, 1, 255]);
    expect(px(op.colorize(mid, 120, 0), 0)).toEqual([128, 128, 128, 255]);
  });
  it('duotone maps black and white to the two colours', () => {
    const r = op.duotone(make(2, 1, [BLACK, WHITE]), [10, 20, 30], [200, 210, 220]);
    expect(px(r, 0)).toEqual([10, 20, 30, 255]);
    expect(px(r, 1)).toEqual([200, 210, 220, 255]);
  });
  it('posterize to 2 levels snaps to 0 or 255', () => {
    expect(px(op.posterize(one([100, 128, 200, 255]), 2), 0)).toEqual([0, 255, 255, 255]);
    expect(px(op.posterize(one([100, 128, 200, 255]), 3), 0)).toEqual([128, 128, 255, 255]);
  });
  it('threshold by luma, inclusive', () => {
    const r = op.threshold(make(3, 1, [RED, GREEN, [128, 128, 128, 255]]), 128);
    expect([px(r, 0)[0], px(r, 1)[0], px(r, 2)[0]]).toEqual([0, 255, 255]);
  });
  it('solarize inverts above the threshold only', () => {
    expect(px(op.solarize(one([100, 200, 128, 255]), 128), 0)).toEqual([100, 55, 128, 255]);
  });
  it('tones lift shadows and pull highlights', () => {
    expect(px(op.tones(one(BLACK), 1, 0), 0)).toEqual([80, 80, 80, 255]);
    expect(px(op.tones(one(WHITE), 0, -1), 0)).toEqual([175, 175, 175, 255]);
    expect(px(op.tones(one([128, 128, 128, 255]), 0, 0), 0)).toEqual([128, 128, 128, 255]);
  });
});

describe('neighbourhood ops', () => {
  const step = make(4, 3, Array.from({ length: 12 }, (_, i) => (i % 4 < 2 ? BLACK : WHITE)));
  it('Sobel on a vertical step edge: strong at the edge, zero in flat areas', () => {
    const e = op.sobel(step);
    const row = [0, 1, 2, 3].map((x) => px(e, 4 + x)[0]);
    expect(row).toEqual([0, 255, 255, 0]); // |Gx| = 4 × 255, capped
    expect(px(op.sobel(step, true), 4)[0]).toBe(255); // dark-lines mode: flat = white
    expect(px(op.sobel(solid(3, 3, [90, 90, 90, 255])), 4)[0]).toBe(0);
  });
  it('emboss: flat areas become mid-grey', () => {
    expect(px(op.emboss(solid(3, 3, [200, 10, 10, 255])), 4)).toEqual([128, 128, 128, 255]);
    expect(px(op.emboss(step), 5)[0]).not.toBe(128);
  });
  it('convolve with identity kernel is a copy', () => {
    const a = make(2, 2, [RED, GREEN, BLUE, WHITE]);
    expect(op.convolve(a, [0, 0, 0, 0, 1, 0, 0, 0, 0]).data).toEqual(a.data);
  });
  it('blur: uniform stays uniform, a dot spreads, radius 0 copies', () => {
    expect(op.blur(solid(5, 5, [40, 80, 120, 255]), 3).data).toEqual(solid(5, 5, [40, 80, 120, 255]).data);
    const dot = make(5, 1, [BLACK, BLACK, WHITE, BLACK, BLACK]);
    const b = op.blur(dot, 1);
    expect(px(b, 2)[0]).toBeLessThan(255);
    expect(px(b, 1)[0]).toBeGreaterThan(0);
    expect(px(b, 1)[0]).toBe(px(b, 3)[0]); // symmetric
    expect(op.blur(dot, 0).data).toEqual(dot.data);
  });
  it('sharpen increases contrast across an edge and leaves flat areas', () => {
    const grey = make(4, 1, [[100, 100, 100, 255], [100, 100, 100, 255], [150, 150, 150, 255], [150, 150, 150, 255]]);
    const s = op.sharpen(grey, 1, 1);
    expect(px(s, 1)[0]).toBeLessThan(100);
    expect(px(s, 2)[0]).toBeGreaterThan(150);
    expect(op.sharpen(solid(3, 3, [70, 70, 70, 255]), 2, 1).data).toEqual(solid(3, 3, [70, 70, 70, 255]).data);
  });
  it('sketch: flat areas turn to white paper', () => {
    expect(px(op.sketch(solid(4, 4, [128, 128, 128, 255]), 2), 5)).toEqual(WHITE);
    expect(px(op.sketch(step, 1), 1)[0]).toBeLessThan(255);
  });
});

describe('stylise ops', () => {
  it('pixelate averages blocks, edge blocks partial', () => {
    const a = make(3, 1, [BLACK, WHITE, [10, 20, 30, 255]]);
    const p = op.pixelate(a, 2);
    expect(px(p, 0)).toEqual([128, 128, 128, 255]);
    expect(px(p, 1)).toEqual([128, 128, 128, 255]);
    expect(px(p, 2)).toEqual([10, 20, 30, 255]);
  });
  it('mosaic splits into even cells', () => {
    const a = make(4, 1, [BLACK, WHITE, WHITE, WHITE]);
    expect([0, 1, 2, 3].map((i) => px(op.mosaic(a, 2, 1), i)[0])).toEqual([128, 128, 255, 255]);
    expect(px(op.mosaic(a, 1, 1), 3)[0]).toBe(191);
  });
  it('halftone: white stays white, black fills the cell, mid-grey is a centred dot', () => {
    expect(op.halftone(solid(4, 4, WHITE), 4).data).toEqual(solid(4, 4, WHITE).data);
    expect(op.halftone(solid(4, 4, BLACK), 4).data).toEqual(solid(4, 4, BLACK).data);
    const h = op.halftone(solid(8, 8, [128, 128, 128, 255]), 8);
    expect(px(h, 0)[0]).toBe(255); // corner: paper
    expect(px(h, 3 * 8 + 3)[0]).toBe(0); // centre: ink
    expect(px(op.halftone(solid(4, 4, [0, 0, 0, 0]), 4), 0)).toEqual(WHITE); // transparent = paper
  });
  it('vignette: centre untouched, corners darker; amount 0 is a copy', () => {
    const a = solid(9, 9, [200, 200, 200, 255]);
    const v = op.vignette(a, 1, 0.3);
    expect(px(v, 40)).toEqual([200, 200, 200, 255]);
    expect(px(v, 0)[0]).toBeLessThan(40);
    expect(op.vignette(a, 0).data).toEqual(a.data);
  });
  it('grain is deterministic, neutral and bounded', () => {
    const a = solid(20, 20, [128, 128, 128, 255]);
    const g = op.grain(a, 0.5, 3);
    expect(op.grain(a, 0.5, 3).data).toEqual(g.data);
    for (let i = 0; i < 400; i++) {
      const [r, gg, b, al] = px(g, i);
      expect(r).toBe(gg); expect(gg).toBe(b); expect(al).toBe(255);
      expect(Math.abs(r - 128)).toBeLessThanOrEqual(32);
    }
    expect(op.grain(a, 0).data).toEqual(a.data);
  });
  it('prng gives numbers in [0, 1)', () => {
    const r = op.prng(42);
    for (let i = 0; i < 1000; i++) { const v = r(); expect(v >= 0 && v < 1).toBe(true); }
  });
});
