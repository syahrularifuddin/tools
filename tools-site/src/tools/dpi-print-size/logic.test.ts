import { describe, expect, it } from 'vitest';
import { printLength, pixelsFor, fitDpi, quality, validateDpi, PAPERS } from './logic';

describe('print size', () => {
  it('known answers', () => {
    expect(printLength(3000, 300, 'in')).toBe(10);
    expect(printLength(3000, 300, 'cm')).toBeCloseTo(25.4, 12);
    expect(printLength(2000, 300, 'mm')).toBeCloseTo(169.333, 3);
    expect(printLength(72, 72, 'in')).toBe(1);
  });
  it('pixels for a print', () => {
    // A4 at 300 DPI is 2480 × 3508 px (rounded)
    expect(Math.round(pixelsFor(210, 300, 'mm'))).toBe(2480);
    expect(Math.round(pixelsFor(297, 300, 'mm'))).toBe(3508);
    expect(pixelsFor(8.5, 300, 'in')).toBe(2550);
    expect(pixelsFor(0, 300, 'in')).toBe(0);
  });
  it('fit DPI picks the better orientation', () => {
    // 3508 × 2480 landscape on A4 portrait -> rotated, 300 DPI
    expect(fitDpi(3508, 2480, 210, 297)).toBeCloseTo(300, 0);
    expect(fitDpi(2480, 3508, 210, 297)).toBeCloseTo(300, 0);
    // 6000 × 4000 on 4×6 in: limited by 4000 px / 4 in = 1000
    expect(fitDpi(6000, 4000, 101.6, 152.4)).toBeCloseTo(1000, 6);
  });
  it('quality bands', () => {
    expect(quality(300)).toBe('Excellent');
    expect(quality(299)).toBe('Good');
    expect(quality(150)).toBe('Fair');
    expect(quality(72)).toBe('Low');
  });
  it('validation', () => {
    expect(validateDpi(0)).toBeTruthy();
    expect(validateDpi(-1)).toBeTruthy();
    expect(validateDpi(NaN)).toBeTruthy();
    expect(validateDpi(300)).toBeNull();
  });
  it('papers are portrait', () => {
    for (const p of PAPERS) expect(p.h).toBeGreaterThan(p.w);
  });
});
