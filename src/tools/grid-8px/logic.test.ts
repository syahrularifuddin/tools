import { describe, expect, it } from 'vitest';
import { snap, scale, scaleCss, columnWidth, span, validateLayout, validateUnit, layoutCss } from './logic';

describe('snap', () => {
  it('known answers on 8 and 4', () => {
    expect(snap(13, 8)).toEqual({ nearest: 16, down: 8, up: 16 });
    expect(snap(11, 8)).toEqual({ nearest: 8, down: 8, up: 16 });
    expect(snap(12, 8).nearest).toBe(16); // half rounds up
    expect(snap(16, 8)).toEqual({ nearest: 16, down: 16, up: 16 });
    expect(snap(13, 4)).toEqual({ nearest: 12, down: 12, up: 16 });
    expect(snap(0, 8)).toEqual({ nearest: 0, down: 0, up: 0 });
    expect(snap(-5, 8)).toEqual({ nearest: -8, down: -8, up: 0 });
  });
  it('fractional units without float noise', () => {
    expect(snap(1, 0.1 + 0.2)).toEqual({ nearest: 0.9, down: 0.9, up: 1.2 });
    expect(snap(0.3, 0.1).up).toBe(0.3);
  });
  it('validation', () => {
    expect(validateUnit(0)).toBeTruthy();
    expect(validateUnit(NaN)).toBeTruthy();
    expect(validateUnit(8)).toBeNull();
  });
});

describe('scale', () => {
  it('multiples', () => {
    expect(scale(8, 6)).toEqual([8, 16, 24, 32, 40, 48]);
    expect(scale(4, 3)).toEqual([4, 8, 12]);
    expect(scale(8, 0)).toEqual([]);
  });
  it('css', () => {
    expect(scaleCss([8, 16])).toBe(':root {\n  --space-1: 8px; /* 0.5rem */\n  --space-2: 16px; /* 1rem */\n}');
  });
});

describe('columns', () => {
  const l = { container: 1200, columns: 12, gutter: 24, margin: 24 };
  it('known answers', () => {
    expect(columnWidth(l)).toBe(74); // (1200 − 48 − 264) / 12
    expect(columnWidth({ container: 1440, columns: 12, gutter: 24, margin: 48 })).toBe(90);
    expect(columnWidth({ container: 1000, columns: 3, gutter: 0, margin: 0 })).toBe(333.333333333);
    expect(span(l, 12)).toBe(1152);
    expect(span(l, 1)).toBe(74);
  });
  it('validation', () => {
    expect(validateLayout(l)).toBeNull();
    expect(validateLayout({ ...l, columns: 0 })).toBeTruthy();
    expect(validateLayout({ ...l, columns: 2.5 })).toBeTruthy();
    expect(validateLayout({ ...l, gutter: -1 })).toBeTruthy();
    expect(validateLayout({ ...l, container: 200 })).toMatch(/no room/);
    expect(validateLayout({ ...l, container: NaN })).toBeTruthy();
  });
  it('css mentions the computed column', () => {
    expect(layoutCss(l)).toContain('--grid-column: 74px;');
  });
});
