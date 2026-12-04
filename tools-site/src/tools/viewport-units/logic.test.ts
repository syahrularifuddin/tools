import { describe, expect, it } from 'vitest';
import { convertVp, unitPx, validateViewport, fluidClamp, clampAt, validateClamp, VP_UNITS } from './logic';

const vp = { width: 1440, height: 900, toolbar: 0 };
const phone = { width: 390, height: 844, toolbar: 100 };

describe('viewport units', () => {
  it('known answers', () => {
    expect(convertVp(50, 'vw', 'px', vp)).toBe(720);
    expect(convertVp(100, 'vh', 'px', vp)).toBe(900);
    expect(convertVp(10, 'vmin', 'px', vp)).toBe(90);
    expect(convertVp(10, 'vmax', 'px', vp)).toBe(144);
    expect(convertVp(144, 'px', 'vw', vp)).toBe(10);
  });
  it('svh / lvh / dvh with browser toolbars', () => {
    expect(convertVp(100, 'lvh', 'px', phone)).toBe(844);
    expect(convertVp(100, 'vh', 'px', phone)).toBe(844);
    expect(convertVp(100, 'svh', 'px', phone)).toBe(744);
    expect(convertVp(100, 'dvh', 'px', phone)).toBe(744);
    expect(convertVp(10, 'vmin', 'px', phone)).toBe(39);
  });
  it('round-trips every unit', () => {
    for (const u of VP_UNITS) expect(convertVp(convertVp(12.5, u, 'px', phone), 'px', u, phone)).toBeCloseTo(12.5, 10);
    expect(unitPx('px', vp)).toBe(1);
  });
  it('validation', () => {
    expect(validateViewport({ width: 0, height: 900, toolbar: 0 })).toBeTruthy();
    expect(validateViewport({ width: NaN, height: 900, toolbar: 0 })).toBeTruthy();
    expect(validateViewport({ width: 400, height: 900, toolbar: 900 })).toBeTruthy();
    expect(validateViewport({ width: 400, height: 900, toolbar: -1 })).toBeTruthy();
    expect(validateViewport(vp)).toBeNull();
  });
});

describe('fluid clamp()', () => {
  const c = { minSize: 16, maxSize: 24, minVw: 360, maxVw: 1280, root: 16 };
  it('known answer: 16→24 px over 360→1280 px', () => {
    // slope = 8/920 px per px = 0.869565 vw; intercept = 16 − 360·8/920 = 12.869565 px = 0.804348 rem
    expect(fluidClamp(c).css).toBe('clamp(1rem, 0.8043rem + 0.8696vw, 1.5rem)');
  });
  it('hits the end points and clamps outside', () => {
    expect(clampAt(c, 360)).toBe(16);
    expect(clampAt(c, 1280)).toBeCloseTo(24, 12);
    expect(clampAt(c, 820)).toBeCloseTo(20, 12);
    expect(clampAt(c, 200)).toBe(16);
    expect(clampAt(c, 4000)).toBe(24);
  });
  it('shrinking sizes use a negative slope', () => {
    const d = { minSize: 48, maxSize: 32, minVw: 400, maxVw: 1200, root: 16 };
    expect(fluidClamp(d).css).toBe('clamp(2rem, 3.5rem - 2vw, 3rem)');
    expect(clampAt(d, 800)).toBe(40);
  });
  it('equal sizes give a flat value', () => {
    expect(fluidClamp({ ...c, maxSize: 16 }).css).toBe('clamp(1rem, 1rem + 0vw, 1rem)');
  });
  it('validation', () => {
    expect(validateClamp({ ...c, maxVw: 360 })).toBeTruthy();
    expect(validateClamp({ ...c, root: 0 })).toBeTruthy();
    expect(validateClamp({ ...c, minSize: NaN })).toBeTruthy();
    expect(validateClamp(c)).toBeNull();
  });
});
