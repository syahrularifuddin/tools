import { describe, expect, it } from 'vitest';
import { asFormat, FORMATS, outputSize, validateDpi, MAX_PIXELS } from './logic';

describe('pdf-to-images logic', () => {
  it('maps formats to extensions and MIME types', () => {
    expect(FORMATS[asFormat('jpeg')].ext).toBe('jpg');
    expect(FORMATS[asFormat('webp')].mime).toBe('image/webp');
    expect(asFormat('gif')).toBe('png');
    expect(asFormat('')).toBe('png');
  });
  it('validates DPI', () => {
    expect(validateDpi(150)).toBeNull();
    expect(validateDpi(36)).toBeNull();
    expect(validateDpi(600)).toBeNull();
    expect(validateDpi(35)).toMatch(/36/);
    expect(validateDpi(601)).toMatch(/600/);
    expect(validateDpi(NaN)).toMatch(/DPI/);
  });
  it('US Letter at 300 dpi is 2550 × 3300', () => {
    expect(outputSize(612, 792, 300)).toEqual({ width: 2550, height: 3300, capped: false });
  });
  it('caps huge pages to the pixel limit, keeping the aspect ratio', () => {
    const r = outputSize(2384, 3370, 600); // A0 at 600 dpi
    expect(r.capped).toBe(true);
    expect(r.width * r.height).toBeLessThanOrEqual(MAX_PIXELS);
    expect(r.width / r.height).toBeCloseTo(2384 / 3370, 2);
  });
});
