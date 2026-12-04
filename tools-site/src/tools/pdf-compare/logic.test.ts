import { describe, expect, it } from 'vitest';
import { diffStats, diffImage, overall, compareScale } from './logic';

const px = (...rgb: number[][]) => new Uint8ClampedArray(rgb.flatMap((c) => [...c, 255]));

describe('diffStats', () => {
  it('counts pixels over the threshold', () => {
    const a = px([255, 255, 255], [0, 0, 0], [100, 100, 100], [10, 10, 10]);
    const b = px([255, 255, 255], [0, 0, 49], [100, 148, 100], [10, 10, 10]);
    expect(diffStats(a, b)).toEqual({ changed: 1, total: 4, fraction: 0.25 });
    expect(diffStats(a, b, 0).changed).toBe(2);
  });
  it('identical and empty images', () => {
    const a = px([1, 2, 3]);
    expect(diffStats(a, a).fraction).toBe(0);
    expect(diffStats(new Uint8ClampedArray(), new Uint8ClampedArray())).toEqual({ changed: 0, total: 0, fraction: 0 });
  });
  it('rejects different sizes', () => {
    expect(() => diffStats(px([0, 0, 0]), px([0, 0, 0], [0, 0, 0]))).toThrow();
  });
});

describe('diffImage', () => {
  it('paints changes red and keeps the rest light grey', () => {
    const out = new Uint8ClampedArray(8);
    diffImage(px([255, 255, 255], [0, 0, 0]), px([255, 255, 255], [255, 0, 0]), out);
    expect([...out]).toEqual([255, 255, 255, 255, 220, 38, 38, 255]);
  });
});

describe('overall', () => {
  it('averages pages; pages in one file only count as fully different', () => {
    const r = overall([
      { page: 1, kind: 'both', fraction: 0, sameSize: true },
      { page: 2, kind: 'both', fraction: 0.5, sameSize: true },
      { page: 3, kind: 'first' },
      { page: 4, kind: 'both', fraction: 0, sameSize: false },
    ]);
    expect(r).toEqual({ fraction: 0.375, differing: 3, total: 4 });
    expect(overall([])).toEqual({ fraction: 0, differing: 0, total: 0 });
  });
  it('compare scale', () => {
    expect(compareScale(600)).toBe(1);
    expect(compareScale(100)).toBe(2);
    expect(compareScale(0)).toBe(1);
  });
});
