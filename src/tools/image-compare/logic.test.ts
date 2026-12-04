import { describe, it, expect } from 'vitest';
import { diffImages, compareSize } from './logic';
import type { Img } from '../image-effects/ops';

const make = (px: number[][], w = px.length, h = 1): Img => ({ data: new Uint8ClampedArray(px.flat()), width: w, height: h });

describe('diffImages', () => {
  it('identical images: no change, infinite PSNR, 100 % similar', () => {
    const a = make([[10, 20, 30, 255], [200, 100, 0, 255]]);
    const d = diffImages(a, make([[10, 20, 30, 255], [200, 100, 0, 255]]));
    expect([d.changed, d.total, d.mae, d.psnr, d.similarity]).toEqual([0, 2, 0, Infinity, 1]);
  });
  it('black vs white: everything changed, PSNR 0 dB', () => {
    const d = diffImages(make([[0, 0, 0, 255]]), make([[255, 255, 255, 255]]));
    expect(d.changed).toBe(1);
    expect(d.mae).toBeCloseTo(191.25); // 3 channels × 255 + alpha 0, over 4
    expect(d.psnr).toBeCloseTo(10 * Math.log10(4 / 3), 6);
    expect([...d.img.data]).toEqual([230, 0, 70, 255]);
  });
  it('one pixel off by 10: tolerance decides whether it counts; MSE-based PSNR', () => {
    const a = make([[100, 100, 100, 255], [50, 50, 50, 255]]);
    const b = make([[110, 100, 100, 255], [50, 50, 50, 255]]);
    expect(diffImages(a, b, 0).changed).toBe(1);
    expect(diffImages(a, b, 10).changed).toBe(0);
    const d = diffImages(a, b);
    expect(d.mae).toBeCloseTo(10 / 8);
    expect(d.psnr).toBeCloseTo(10 * Math.log10((255 * 255) / (100 / 8)), 6);
    expect(d.img.data[4]).toBe(d.img.data[5]); // unchanged pixel drawn as faded grey
  });
  it('alpha differences count', () => {
    expect(diffImages(make([[0, 0, 0, 0]]), make([[0, 0, 0, 255]])).changed).toBe(1);
  });
  it('size mismatch throws', () => {
    expect(() => diffImages(make([[0, 0, 0, 0]]), make([[0, 0, 0, 0], [0, 0, 0, 0]]))).toThrow();
  });
});

describe('compareSize', () => {
  it('keeps small images, scales big ones to the cap with the same ratio', () => {
    expect(compareSize(96, 64)).toEqual({ w: 96, h: 64 });
    const s = compareSize(8000, 6000);
    expect(s.w * s.h).toBeLessThanOrEqual(4_000_000 * 1.001);
    expect(s.w / s.h).toBeCloseTo(8000 / 6000, 2);
  });
});
