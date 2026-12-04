import { describe, expect, it } from 'vitest';
import { toPx, fromPx, cssNum, cssScale, validateSizes, UNITS } from './logic';

describe('px / rem / em / pt / %', () => {
  it('known answers at 16px root', () => {
    expect(fromPx('rem', 24, 16, 16)).toBe(1.5);
    expect(fromPx('rem', 14, 16, 16)).toBe(0.875);
    expect(fromPx('pt', 16, 16, 16)).toBe(12);
    expect(fromPx('pct', 24, 16, 16)).toBe(150);
    expect(toPx('rem', 2.5, 16, 16)).toBe(40);
    expect(toPx('pt', 12, 16, 16)).toBe(16);
    expect(toPx('pct', 62.5, 16, 16)).toBe(10);
  });
  it('em uses the parent, rem the root', () => {
    expect(fromPx('em', 24, 16, 12)).toBe(2);
    expect(fromPx('rem', 24, 10, 12)).toBe(2.4);
  });
  it('round-trips every unit', () => {
    for (const u of UNITS) expect(fromPx(u, toPx(u, 1.234, 18, 14), 18, 14)).toBeCloseTo(1.234, 12);
  });
  it('zero and negative pass through', () => {
    expect(fromPx('rem', 0, 16, 16)).toBe(0);
    expect(fromPx('rem', -8, 16, 16)).toBe(-0.5);
  });
  it('css output has no float noise', () => {
    expect(cssNum(13 / 16)).toBe('0.8125');
    expect(cssNum(10 / 3)).toBe('3.3333');
    expect(cssNum(0.1 + 0.2)).toBe('0.3');
    expect(cssScale([8, 24], 16)).toBe(':root {\n  --size-8: 0.5rem; /* 8px */\n  --size-24: 1.5rem; /* 24px */\n}');
  });
  it('validation', () => {
    expect(validateSizes(0, 16)).toBeTruthy();
    expect(validateSizes(16, -1)).toBeTruthy();
    expect(validateSizes(NaN, 16)).toBeTruthy();
    expect(validateSizes(16, 16)).toBeNull();
  });
});
