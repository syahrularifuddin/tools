import { describe, it, expect } from 'vitest';
import { rotatedBox, straightenZoom, normAngle, isQuarter, parseRatio, ratioCrop, outputSize } from './logic';

describe('rotation', () => {
  it('quarter turns swap sides exactly', () => {
    expect(rotatedBox(96, 64, 90)).toEqual({ w: 64, h: 96 });
    expect(rotatedBox(96, 64, 180)).toEqual({ w: 96, h: 64 });
    expect(rotatedBox(96, 64, -90)).toEqual({ w: 64, h: 96 });
  });
  it('45° box of a square is side × √2', () => {
    expect(rotatedBox(100, 100, 45)).toEqual({ w: 141, h: 141 });
  });
  it('straighten zoom: 0° is 1, a square at 45° needs √2', () => {
    expect(straightenZoom(100, 50, 0)).toBe(1);
    expect(straightenZoom(100, 100, 45)).toBeCloseTo(Math.SQRT2, 12);
    // 4:3 at 5°: cos 5° + (3/4) sin 5° vs cos 5° + (4/3) sin 5°, the larger wins
    const c = Math.cos(Math.PI / 36), s = Math.sin(Math.PI / 36);
    expect(straightenZoom(400, 300, 5)).toBeCloseTo(c + (4 / 3) * s, 12);
    expect(straightenZoom(400, 300, -5)).toBeCloseTo(c + (4 / 3) * s, 12);
  });
  it('normAngle and isQuarter', () => {
    expect(normAngle(-90)).toBe(270);
    expect(normAngle(450)).toBe(90);
    expect(isQuarter(270)).toBe(true);
    expect(isQuarter(2.5)).toBe(false);
  });
});

describe('outputSize', () => {
  it('rotates, straightens and frames', () => {
    expect(outputSize(96, 64, { rotate: 90, straighten: false, pad: 0 })).toEqual({ w: 64, h: 96 });
    expect(outputSize(96, 64, { rotate: 3, straighten: true, pad: 0 })).toEqual({ w: 96, h: 64 });
    expect(outputSize(96, 64, { rotate: 93, straighten: true, pad: 0 })).toEqual({ w: 64, h: 96 });
    expect(outputSize(96, 64, { rotate: 0, straighten: false, pad: 10 })).toEqual({ w: 116, h: 84 });
  });
});

describe('ratios and crops', () => {
  it('parseRatio', () => {
    expect(parseRatio('16:9')).toBeCloseTo(16 / 9, 12);
    expect(parseRatio('4x5')).toBe(0.8);
    expect(parseRatio(' 1.5 ')).toBe(1.5);
    expect(parseRatio('3 / 2')).toBe(1.5);
    expect(parseRatio('0:1')).toBeNull();
    expect(parseRatio('a:b')).toBeNull();
    expect(parseRatio('')).toBeNull();
  });
  it('ratioCrop takes the largest centred area', () => {
    expect(ratioCrop(96, 64, 1)).toEqual({ x: 16, y: 0, w: 64, h: 64 });
    expect(ratioCrop(1000, 1000, 16 / 9)).toEqual({ x: 0, y: 219, w: 1000, h: 563 });
    expect(ratioCrop(96, 64, 1.5)).toEqual({ x: 0, y: 0, w: 96, h: 64 });
  });
  it('anchors', () => {
    expect(ratioCrop(96, 64, 1, 'left')).toEqual({ x: 0, y: 0, w: 64, h: 64 });
    expect(ratioCrop(96, 64, 1, 'right')).toEqual({ x: 32, y: 0, w: 64, h: 64 });
    expect(ratioCrop(100, 200, 1, 'top')).toEqual({ x: 0, y: 0, w: 100, h: 100 });
    expect(ratioCrop(100, 200, 1, 'bottom')).toEqual({ x: 0, y: 100, w: 100, h: 100 });
  });
});
