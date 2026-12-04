import { describe, it, expect } from 'vitest';
import { makeClamp, validate, parseClamp, evalClamp, bounds, clampAt, lineHeightFor, type ParsedClamp } from './logic';

const base = { minSize: 16, maxSize: 32, minVw: 320, maxVw: 1280, root: 16 };

describe('makeClamp', () => {
  it('known answer: 16→32px over 320–1280px', () => {
    const r = makeClamp(base);
    expect(r.css).toBe('clamp(1rem, 0.6667rem + 1.6667vw, 2rem)');
    expect(r.slope).toBeCloseTo(1 / 60, 10);
    expect(r.intercept).toBeCloseTo(32 / 3, 10);
    expect(makeClamp(base, 'px').css).toBe('clamp(16px, 10.6667px + 1.6667vw, 32px)');
  });
  it('handles a negative intercept', () => {
    expect(makeClamp({ minSize: 16, maxSize: 64, minVw: 400, maxVw: 1000, root: 16 }, 'px').css).toBe('clamp(16px, -16px + 8vw, 64px)');
  });
  it('respects the root size', () => {
    expect(makeClamp({ ...base, root: 10 }).css).toBe('clamp(1.6rem, 1.0667rem + 1.6667vw, 3.2rem)');
  });
  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, maxSize: 16 })).toMatch(/greater than the min size/);
    expect(validate({ ...base, maxVw: 320 })).toMatch(/viewport/);
    expect(validate({ ...base, root: 0 })).toMatch(/Root/);
    expect(validate({ ...base, minSize: NaN })).toMatch(/every field/);
    expect(validate({ ...base, minSize: -1 })).toMatch(/greater than 0/);
  });
});

describe('parseClamp / evalClamp', () => {
  it('round-trips the generated clamp()', () => {
    const p = parseClamp('clamp(1rem, 0.6667rem + 1.6667vw, 2rem)', 16) as ParsedClamp;
    expect(p.min).toBe(16);
    expect(p.max).toBe(32);
    expect(evalClamp(p, 320)).toBeCloseTo(16, 2);
    expect(evalClamp(p, 800)).toBeCloseTo(24, 2);
    expect(evalClamp(p, 1920)).toBe(32);
    expect(evalClamp(p, 0)).toBe(16);
    const b = bounds(p)!;
    expect(b.from).toBeCloseTo(320, 0);
    expect(b.to).toBeCloseTo(1280, 0);
  });
  it('accepts px, calc(), minus signs and a trailing semicolon', () => {
    const p = parseClamp('clamp(16px, calc(-16px + 8vw), 64px);', 16) as ParsedClamp;
    expect(evalClamp(p, 700)).toBe(40);
    const q = parseClamp('CLAMP( 1.5rem , 1rem+1vw , 3rem )', 16) as ParsedClamp;
    expect(evalClamp(q, 1000)).toBe(26);
  });
  it('rejects junk', () => {
    expect(parseClamp('', 16)).toMatch(/clamp\(min/);
    expect(parseClamp('min(1rem, 2vw)', 16)).toMatch(/clamp\(min/);
    expect(parseClamp('clamp(1rem, 2vh, 2rem)', 16)).toMatch(/px, rem or vw/);
    expect(parseClamp('clamp(2vw, 1rem, 2rem)', 16)).toMatch(/only in the middle/);
    expect(parseClamp('clamp(3rem, 1rem + 1vw, 2rem)', 16)).toMatch(/larger/);
    expect(parseClamp('clamp(1rem, 1rem + 1vw, 2rem)', 0)).toMatch(/Root/);
  });
  it('agrees with the v1 clampAt', () => {
    const p = parseClamp(makeClamp(base, 'px').css, 16) as ParsedClamp;
    for (const w of [200, 320, 500, 1000, 1280, 2000]) expect(evalClamp(p, w)).toBeCloseTo(clampAt(base, w), 3);
  });
  it('no bounds for a flat clamp', () => {
    expect(bounds(parseClamp('clamp(1rem, 1.5rem, 2rem)', 16) as ParsedClamp)).toBeNull();
  });
});

describe('lineHeightFor', () => {
  it('rounds to the nearest 4px and tightens with size', () => {
    expect(lineHeightFor(16)).toEqual({ px: 24, ratio: 1.5 }); // 16 × 1.57 = 25.2 → 24
    expect(lineHeightFor(14).px).toBe(24); // 22.4 → 24
    expect(lineHeightFor(48).px).toBe(56); // 55.2 → 56
    expect(lineHeightFor(64).px).toBe(72); // 73.6 → 72
    expect(lineHeightFor(48).ratio).toBeLessThan(lineHeightFor(14).ratio);
  });
});
