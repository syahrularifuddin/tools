import { describe, expect, it } from 'vitest';
import { placement } from './logic';

describe('placement', () => {
  it('fill crops the centre to the target ratio', () => {
    // 96×64 into a square: keep a 64×64 middle.
    expect(placement(96, 64, 1080, 1080, 'fill')).toEqual({ crop: { x: 16, y: 0, w: 64, h: 64 }, dst: { x: 0, y: 0, w: 1080, h: 1080 } });
  });
  it('fill honours the anchor', () => {
    expect(placement(96, 64, 1080, 1080, 'fill', 'left').crop).toEqual({ x: 0, y: 0, w: 64, h: 64 });
    expect(placement(100, 400, 1600, 900, 'fill', 'top').crop).toEqual({ x: 0, y: 0, w: 100, h: 56 });
  });
  it('fit letterboxes a wide photo in a square', () => {
    expect(placement(96, 64, 1080, 1080, 'fit')).toEqual({ crop: { x: 0, y: 0, w: 96, h: 64 }, dst: { x: 0, y: 180, w: 1080, h: 720 } });
  });
  it('fit pillarboxes a tall photo in a wide banner, blur places the same way', () => {
    const p = placement(1080, 1920, 1500, 500, 'blur');
    expect(p.dst).toEqual({ x: 610, y: 0, w: 281, h: 500 });
  });
  it('same ratio fills exactly either way', () => {
    expect(placement(1200, 630, 1200, 630, 'fit').dst).toEqual({ x: 0, y: 0, w: 1200, h: 630 });
    expect(placement(1200, 630, 1200, 630, 'fill').crop).toEqual({ x: 0, y: 0, w: 1200, h: 630 });
  });
  it('tiny sources never give zero-size rectangles', () => {
    const p = placement(1, 1000, 1500, 500, 'fit');
    expect(p.dst.w).toBe(1);
    expect(placement(1000, 1, 1080, 1920, 'fill').crop.w).toBe(1);
  });
});
