import { describe, it, expect } from 'vitest';
import { resolveSize, patternTile, mulberry32, addGrain, fileName } from './logic';

describe('resolveSize', () => {
  it('reads presets', () => expect(resolveSize('1920x1080', 0, 0)).toEqual({ w: 1920, h: 1080 }));
  it('validates custom sizes', () => {
    expect(resolveSize('custom', 300, 200)).toEqual({ w: 300, h: 200 });
    expect(resolveSize('custom', 0, 200)).toHaveProperty('error');
    expect(resolveSize('custom', 300.5, 200)).toHaveProperty('error');
    expect(resolveSize('custom', NaN, 200)).toHaveProperty('error');
    expect(resolveSize('custom', 9000, 10)).toHaveProperty('error');
    expect(resolveSize('custom', 8000, 8000)).toHaveProperty('error');
  });
});

describe('patternTile', () => {
  it('centres one dot per cell', () => {
    expect(patternTile('dots', 40, 0.5)).toEqual({ size: 40, shapes: [{ type: 'circle', cx: 20, cy: 20, r: 10 }] });
  });
  it('makes a checkerboard tile twice the cell', () => {
    const t = patternTile('checks', 10, 0.5);
    expect(t.size).toBe(20);
    expect(t.shapes).toHaveLength(2);
  });
  it('splits diagonal stripes into two polygons that tile seamlessly', () => {
    expect(patternTile('diagonal', 20, 0.25).shapes).toEqual([
      { type: 'poly', points: [0, 0, 5, 0, 0, 5] },
      { type: 'poly', points: [0, 20, 20, 0, 20, 5, 5, 20] },
    ]);
  });
  it('extends the zigzag past both edges so the joins line up', () => {
    const z = patternTile('zigzag', 20, 0.3).shapes[0];
    expect(z.type === 'line' && z.points[0] < 0 && z.points[z.points.length - 2] > 20).toBe(true);
  });
  it('clamps weight and has no shapes for none', () => {
    expect(patternTile('stripes', 10, 5).shapes[0]).toMatchObject({ w: 9.5 });
    expect(patternTile('none', 10, 0.5).shapes).toEqual([]);
  });
});

describe('mulberry32', () => {
  it('is deterministic and in [0, 1)', () => {
    const a = mulberry32(42), b = mulberry32(42);
    const xs = Array.from({ length: 1000 }, () => a());
    expect(xs).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(Math.abs(mean - 0.5)).toBeLessThan(0.05);
  });
  it('differs between seeds', () => expect(mulberry32(1)()).not.toBe(mulberry32(2)()));
});

describe('addGrain', () => {
  const grey = (w: number, h: number) => new Uint8ClampedArray(w * h * 4).fill(128);
  it('does nothing at strength 0', () => {
    const px = grey(4, 4);
    addGrain(px, 4, 4, { strength: 0, mono: true, grain: 1, seed: 1 });
    expect([...px].every((v) => v === 128)).toBe(true);
  });
  it('stays within ±64 levels at full strength and keeps alpha', () => {
    const px = grey(16, 16);
    addGrain(px, 16, 16, { strength: 100, mono: false, grain: 1, seed: 7 });
    for (let i = 0; i < px.length; i += 4) {
      for (let c = 0; c < 3; c++) expect(Math.abs(px[i + c] - 128)).toBeLessThanOrEqual(64);
      expect(px[i + 3]).toBe(128);
    }
  });
  it('mono grain moves R, G and B together', () => {
    const px = grey(8, 8);
    addGrain(px, 8, 8, { strength: 50, mono: true, grain: 1, seed: 3 });
    for (let i = 0; i < px.length; i += 4) expect(new Set([px[i], px[i + 1], px[i + 2]]).size).toBe(1);
  });
  it('uses one value per grain block, also at ragged edges', () => {
    const px = grey(5, 3);
    addGrain(px, 5, 3, { strength: 80, mono: true, grain: 2, seed: 9 });
    const at = (x: number, y: number) => px[(y * 5 + x) * 4];
    expect(at(0, 0)).toBe(at(1, 1));
    expect(at(2, 0)).toBe(at(3, 1));
    expect(at(4, 0)).toBe(at(4, 1));
  });
  it('is reproducible from the seed', () => {
    const a = grey(6, 6), b = grey(6, 6);
    addGrain(a, 6, 6, { strength: 40, mono: false, grain: 1, seed: 5 });
    addGrain(b, 6, 6, { strength: 40, mono: false, grain: 1, seed: 5 });
    expect(a).toEqual(b);
  });
});

it('names files', () => expect(fileName('noise', 512, 512, 'png')).toBe('noise-512x512.png'));
