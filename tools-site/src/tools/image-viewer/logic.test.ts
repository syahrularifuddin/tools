import { describe, it, expect } from 'vitest';
import { fitView, zoomAt, zoomTo, clampPan, wrap, MAX_SCALE } from './logic';

describe('fitView', () => {
  it('shrinks big images and centres them', () => {
    expect(fitView(4000, 3000, 800, 600)).toEqual({ scale: 0.2, x: 0, y: 0 });
    expect(fitView(1000, 3000, 800, 600)).toEqual({ scale: 0.2, x: 300, y: 0 });
  });
  it('never enlarges small images', () => {
    expect(fitView(96, 64, 800, 600)).toEqual({ scale: 1, x: 352, y: 268 });
  });
});

describe('zoomAt', () => {
  it('keeps the point under the cursor fixed', () => {
    const v = { scale: 1, x: 100, y: 50 };
    const z = zoomAt(v, 2, 300, 250); // image point (200, 200) is under the cursor
    expect(z).toEqual({ scale: 2, x: -100, y: -150 });
    expect((300 - z.x) / z.scale).toBe(200);
  });
  it('clamps the scale', () => {
    expect(zoomAt({ scale: 20, x: 0, y: 0 }, 10, 0, 0).scale).toBe(MAX_SCALE);
  });
  it('zoomTo 100 % around the centre', () => {
    expect(zoomTo({ scale: 0.5, x: 0, y: 0 }, 1, 800, 600)).toEqual({ scale: 1, x: -400, y: -300 });
  });
});

describe('clampPan and wrap', () => {
  it('keeps part of the image on screen', () => {
    expect(clampPan({ scale: 1, x: 5000, y: -5000 }, 1000, 1000, 800, 600)).toEqual({ scale: 1, x: 752, y: -952 });
    expect(clampPan({ scale: 1, x: 10, y: 10 }, 20, 20, 800, 600)).toEqual({ scale: 1, x: 10, y: 10 });
  });
  it('wraps indexes', () => {
    expect(wrap(-1, 3)).toBe(2);
    expect(wrap(3, 3)).toBe(0);
    expect(wrap(1, 0)).toBe(0);
  });
});
