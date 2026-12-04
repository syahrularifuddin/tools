import { describe, expect, it } from 'vitest';
import { avatarCrop, avatarSize, clampRadius, frameLayout, radiusFromPct } from './logic';

describe('frameLayout', () => {
  it('adds border and margin on every side', () => {
    const f = frameLayout(96, 64, { margin: 32, border: 8, radius: 0 });
    expect([f.W, f.H]).toEqual([176, 144]);
    expect(f.outer).toEqual({ x: 32, y: 32, w: 112, h: 80, r: 0 });
    expect(f.inner).toEqual({ x: 40, y: 40, w: 96, h: 64, r: 0 });
  });
  it('grows the outer radius by the border so the band is even', () => {
    const f = frameLayout(100, 100, { margin: 0, border: 10, radius: 20 });
    expect(f.outer.r).toBe(30);
    expect(f.inner.r).toBe(20);
  });
  it('clamps radius, rounds and ignores negatives and junk', () => {
    const f = frameLayout(40, 20, { margin: -5, border: NaN, radius: 99 });
    expect([f.W, f.H, f.inner.r]).toEqual([40, 20, 10]);
    expect(frameLayout(10, 10, { margin: 2.6, border: 0.4, radius: 0 }).W).toBe(16);
  });
});

describe('radius helpers', () => {
  it('uses the short side', () => {
    expect(radiusFromPct(50, 200, 100)).toBe(50);
    expect(radiusFromPct(10, 200, 100)).toBe(10);
    expect(radiusFromPct(80, 200, 100)).toBe(50);
    expect(radiusFromPct(NaN, 200, 100)).toBe(0);
    expect(clampRadius(-3, 10, 10)).toBe(0);
    expect(clampRadius(7, 10, 10)).toBe(5);
  });
});

describe('avatarCrop', () => {
  it('centres the largest square by default', () => {
    expect(avatarCrop(96, 64, 1, 0, 0)).toEqual({ x: 16, y: 0, w: 64, h: 64 });
    expect(avatarCrop(64, 96, 1, 0, 0)).toEqual({ x: 0, y: 16, w: 64, h: 64 });
  });
  it('pans to the edges', () => {
    expect(avatarCrop(96, 64, 1, -100, 0)).toEqual({ x: 0, y: 0, w: 64, h: 64 });
    expect(avatarCrop(96, 64, 1, 100, 100)).toEqual({ x: 32, y: 0, w: 64, h: 64 });
  });
  it('zooms in around the pan point', () => {
    expect(avatarCrop(100, 100, 2, 0, 0)).toEqual({ x: 25, y: 25, w: 50, h: 50 });
    expect(avatarCrop(100, 100, 2, 100, -100)).toEqual({ x: 50, y: 0, w: 50, h: 50 });
  });
  it('treats zoom below 1, junk and out-of-range pan safely', () => {
    expect(avatarCrop(100, 50, 0.2, 500, NaN)).toEqual({ x: 50, y: 0, w: 50, h: 50 });
    expect(avatarCrop(1, 1, 50, 0, 0)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });
});

describe('avatarSize', () => {
  const c = { x: 0, y: 0, w: 64, h: 64 };
  it('keeps the crop size or uses the chosen one', () => {
    expect(avatarSize('original', c)).toBe(64);
    expect(avatarSize('512', c)).toBe(512);
    expect(avatarSize('junk', c)).toBe(64);
    expect(avatarSize('99999', c)).toBe(4096);
  });
});
