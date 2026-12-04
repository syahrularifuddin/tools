import { describe, it, expect } from 'vitest';
import { clampRect, fitRatio, dragRect, setSide } from './logic';

const W = 400, H = 300;
const r0 = { x: 100, y: 100, w: 100, h: 100 };

describe('clampRect', () => {
  it('keeps typed values inside the image', () => {
    expect(clampRect({ x: -5, y: 10, w: 500, h: 20 }, W, H)).toEqual({ x: 0, y: 10, w: 400, h: 20 });
    expect(clampRect({ x: 390, y: 290, w: 50, h: 50 }, W, H)).toEqual({ x: 350, y: 250, w: 50, h: 50 });
    expect(clampRect({ x: NaN, y: 0, w: 0, h: 10.6 }, W, H)).toEqual({ x: 0, y: 0, w: 1, h: 11 });
  });
});

describe('fitRatio', () => {
  it('largest centred area of the ratio', () => {
    expect(fitRatio({ x: 0, y: 0, w: 400, h: 300 }, 1, W, H)).toEqual({ x: 50, y: 0, w: 300, h: 300 });
    expect(fitRatio({ x: 0, y: 0, w: 400, h: 300 }, 16 / 9, W, H)).toEqual({ x: 0, y: 38, w: 400, h: 225 });
    expect(fitRatio(r0, null, W, H)).toEqual(r0);
  });
});

describe('dragRect without a ratio', () => {
  it('moves inside the bounds', () => {
    expect(dragRect(r0, 'move', 50, -500, W, H, null)).toEqual({ x: 150, y: 0, w: 100, h: 100 });
    expect(dragRect(r0, 'move', 1000, 1000, W, H, null)).toEqual({ x: 300, y: 200, w: 100, h: 100 });
  });
  it('edges and corners', () => {
    expect(dragRect(r0, 'e', 30, 99, W, H, null)).toEqual({ x: 100, y: 100, w: 130, h: 100 });
    expect(dragRect(r0, 'nw', -20, -40, W, H, null)).toEqual({ x: 80, y: 60, w: 120, h: 140 });
    expect(dragRect(r0, 'w', 500, 0, W, H, null)).toEqual({ x: 199, y: 100, w: 1, h: 100 });
    expect(dragRect(r0, 'se', 1000, 1000, W, H, null)).toEqual({ x: 100, y: 100, w: 300, h: 200 });
  });
});

describe('dragRect with a ratio', () => {
  it('corner keeps the opposite corner fixed', () => {
    expect(dragRect(r0, 'se', 50, 0, W, H, 1)).toEqual({ x: 100, y: 100, w: 150, h: 150 });
    expect(dragRect(r0, 'nw', -50, -10, W, H, 1)).toEqual({ x: 50, y: 50, w: 150, h: 150 });
  });
  it('shrinks to stay inside', () => {
    // se from (100,100): room is 300 × 200, so a square stops at 200
    expect(dragRect(r0, 'se', 1000, 1000, W, H, 1)).toEqual({ x: 100, y: 100, w: 200, h: 200 });
  });
  it('side handles keep the other axis centred', () => {
    expect(dragRect(r0, 'e', 20, 0, W, H, 1)).toEqual({ x: 100, y: 90, w: 120, h: 120 });
    expect(dragRect(r0, 's', 0, 40, W, H, 2)).toEqual({ x: 10, y: 100, w: 280, h: 140 });
  });
});

describe('setSide', () => {
  it('free and locked ratio', () => {
    expect(setSide(r0, 'w', 50, null, W, H)).toEqual({ x: 100, y: 100, w: 50, h: 100 });
    expect(setSide(r0, 'w', 160, 16 / 9, W, H)).toEqual({ x: 100, y: 100, w: 160, h: 90 });
    expect(setSide(r0, 'h', 1000, 1, W, H)).toEqual({ x: 100, y: 0, w: 300, h: 300 });
    expect(setSide(r0, 'w', NaN, 1, W, H)).toEqual(r0);
  });
});
