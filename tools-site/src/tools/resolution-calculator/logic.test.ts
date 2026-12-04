import { describe, expect, it } from 'vitest';
import { screen, simplify, PRESETS } from './logic';

describe('resolution', () => {
  it('27-inch 4K: 163.18 PPI, 0.1557 mm pitch', () => {
    const s = screen(3840, 2160, 27)!;
    expect(s.ppi).toBeCloseTo(Math.sqrt(3840 ** 2 + 2160 ** 2) / 27, 10);
    expect(s.ppi).toBeCloseTo(163.18, 2);
    expect(s.dotPitchMm).toBeCloseTo(0.15566, 4);
    // a 27" 16:9 panel is about 23.53" × 13.24"
    expect(s.widthIn).toBeCloseTo(23.53, 2);
    expect(s.heightIn).toBeCloseTo(13.24, 2);
  });
  it('24-inch FHD ≈ 91.79 PPI; 13.3-inch 2560×1600 ≈ 227 PPI', () => {
    expect(screen(1920, 1080, 24)!.ppi).toBeCloseTo(91.79, 2);
    expect(screen(2560, 1600, 13.3)!.ppi).toBeCloseTo(226.98, 2);
  });
  it('rejects bad input', () => {
    expect(screen(1920, 1080, 0)).toBeNull();
    expect(screen(1920, 1080, -5)).toBeNull();
    expect(screen(NaN, 1080, 24)).toBeNull();
    expect(screen(1920, 1080, Infinity)).toBeNull();
  });
  it('presets are 16:9', () => {
    for (const p of PRESETS) expect(simplify(p.w, p.h)).toEqual([16, 9]);
  });
});
