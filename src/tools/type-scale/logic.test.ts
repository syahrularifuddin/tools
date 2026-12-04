import { describe, it, expect } from 'vitest';
import { typeScale, scaleCss, fluidScale, fluidCss, validateFluid, validateScale, RATIOS } from './logic';

describe('type scale', () => {
  it('known answers: 16px major third', () => {
    const s = typeScale(16, 1.25, 2, 1);
    expect(s.map((x) => x.px)).toEqual([25, 20, 16, 12.8]);
    expect(scaleCss(s)).toContain('--step--1: 0.8rem; /* 12.8px */');
    expect(scaleCss(typeScale(16, 4 / 3, 1, 0))).toContain('--step-1: 1.3333rem;');
  });
  it('ratio presets run minor second to golden', () => {
    expect(RATIOS[0].value).toBeCloseTo(1.0667, 4);
    expect(RATIOS.at(-1)!.value).toBeCloseTo(1.618, 3);
  });
  it('validates', () => {
    expect(validateScale(16, 1, 3, 2)).toMatch(/Ratio/);
    expect(validateScale(0, 1.2, 3, 2)).toMatch(/Base/);
    expect(validateScale(16, 1.2, 13, 2)).toMatch(/Steps/);
  });
});

describe('fluid scale', () => {
  const f = { base: 16, ratio: 1.2, minVw: 320, maxVw: 1280 };
  it('step 0 grows from 16 to 18px; equal sizes give a plain rem', () => {
    const steps = fluidScale(typeScale(18, 1.25, 1, 0), f, 16);
    expect(steps[1]).toMatchObject({ step: 0, small: 16, large: 18 });
    expect(steps[1].css).toBe('clamp(1rem, 0.9583rem + 0.2083vw, 1.125rem)');
    expect(fluidScale(typeScale(16, 1.2, 0, 0), f, 16)[0].css).toBe('1rem');
    expect(fluidCss(steps)).toContain('--step-1: clamp(1.2rem,');
  });
  it('validates', () => {
    expect(validateFluid(f)).toBeNull();
    expect(validateFluid({ ...f, ratio: 0.9 })).toMatch(/ratio/);
    expect(validateFluid({ ...f, maxVw: 100 })).toMatch(/viewport/);
    expect(validateFluid({ ...f, base: NaN })).toMatch(/base/);
  });
});
