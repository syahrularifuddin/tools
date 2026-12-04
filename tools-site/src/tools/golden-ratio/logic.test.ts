import { describe, expect, it } from 'vitest';
import { PHI, split, extend, typeScale, scaleCss, validateScale, RATIOS } from './logic';

describe('golden ratio', () => {
  it('φ identities', () => {
    expect(PHI).toBeCloseTo(1.6180339887, 10);
    expect(PHI * PHI).toBeCloseTo(PHI + 1, 12);
    expect(1 / PHI).toBeCloseTo(PHI - 1, 12);
  });
  it('split', () => {
    const { a, b } = split(100);
    expect(a).toBeCloseTo(61.803398875, 9);
    expect(b).toBeCloseTo(38.196601125, 9);
    expect(a / b).toBeCloseTo(PHI, 12);
    expect(a + b).toBeCloseTo(100, 12);
    expect(split(200).a).toBeCloseTo(123.607, 3);
    expect(split(0)).toEqual({ a: 0, b: 0 });
  });
  it('extend', () => {
    const e = extend(100);
    expect(e.total).toBeCloseTo(161.803398875, 9);
    expect(e.added).toBeCloseTo(61.803398875, 9);
    expect(e.shorter).toBeCloseTo(61.803398875, 9);
  });
});

describe('type scale', () => {
  it('perfect fourth from 16 px', () => {
    const s = typeScale(16, 4 / 3, 2, 1);
    expect(s.map((x) => x.step)).toEqual([2, 1, 0, -1]);
    expect(s[0].px).toBeCloseTo(28.4444, 4);
    expect(s[1].px).toBeCloseTo(21.3333, 4);
    expect(s[2]).toEqual({ step: 0, px: 16, rem: 1 });
    expect(s[3].px).toBe(12);
  });
  it('golden from 16 px', () => {
    const s = typeScale(16, PHI, 1, 0);
    expect(s[0].px).toBeCloseTo(25.8885, 4);
  });
  it('css', () => {
    expect(scaleCss(typeScale(16, 1.25, 1, 1))).toBe(':root {\n  --step-1: 1.25rem; /* 20px */\n  --step-0: 1rem; /* 16px */\n  --step--1: 0.8rem; /* 12.8px */\n}');
  });
  it('validation', () => {
    expect(validateScale(0, 1.5, 3, 1)).toBeTruthy();
    expect(validateScale(16, 1, 3, 1)).toBeTruthy();
    expect(validateScale(16, NaN, 3, 1)).toBeTruthy();
    expect(validateScale(16, 1.5, -1, 1)).toBeTruthy();
    expect(validateScale(16, 1.5, 13, 1)).toBeTruthy();
    expect(validateScale(16, 1.5, 2.5, 1)).toBeTruthy();
    expect(validateScale(16, 1.5, 3, 1)).toBeNull();
  });
  it('ratios are ascending and > 1', () => {
    for (let i = 1; i < RATIOS.length; i++) expect(RATIOS[i].value).toBeGreaterThan(RATIOS[i - 1].value);
    expect(RATIOS[0].value).toBeGreaterThan(1);
  });
});
