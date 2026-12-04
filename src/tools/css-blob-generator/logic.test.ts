import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import * as random from '../../lib/random';
import { blobDecls, parseShape, randomShape, shapeText, validateBlob, type Shape } from './logic';

describe('blob shapes', () => {
  it('parses and prints 8-value radii', () => {
    const s = parseShape('58% 42% 33% 67% / 55% 31% 69% 45%');
    expect(s).toEqual([58, 42, 33, 67, 55, 31, 69, 45]);
    expect(shapeText(s!)).toBe('58% 42% 33% 67% / 55% 31% 69% 45%');
    expect(parseShape('10 20 30 40/50 60 70 80.5')).toEqual([10, 20, 30, 40, 50, 60, 70, 80.5]);
  });
  it('rejects bad shapes', () => {
    for (const bad of ['', '50%', '1 2 3 4 5 6 7 8', '1 2 3 / 4 5 6 7 8', '1 2 3 4 / 5 6 7 101', 'a b c d / e f g h', '1 2 3 4 / 5 6 7 8 / 9']) expect(parseShape(bad)).toBeNull();
  });
  it('random blobs keep every edge at 100%', () => {
    for (let i = 0; i < 200; i++) {
      const [tl, tr, br, bl, vtl, vtr, vbr, vbl] = randomShape(30, random);
      expect(tl + tr).toBe(100);
      expect(br + bl).toBe(100);
      expect(vtl + vbl).toBe(100);
      expect(vtr + vbr).toBe(100);
      for (const v of [tl, tr, br, bl, vtl, vtr, vbr, vbl]) { expect(v).toBeGreaterThanOrEqual(20); expect(v).toBeLessThanOrEqual(80); }
    }
  });
  it('wobble 0 is a circle; uses the injected generator', () => {
    expect(randomShape(0, random)).toEqual([50, 50, 50, 50, 50, 50, 50, 50]);
    expect(randomShape(10, { randInt: (min) => min })).toEqual([40, 60, 60, 40, 40, 40, 60, 60]);
  });
  it('declarations and validation', () => {
    const shape: Shape = [50, 50, 50, 50, 50, 50, 50, 50];
    const d = Object.fromEntries(blobDecls({ shape, width: 200, height: 150, color: parseColor('#f00')!, color2: parseColor('#00f')! }));
    expect(d.width).toBe('200px');
    expect(d.background).toBe('linear-gradient(135deg, #ff0000, #0000ff)');
    expect(blobDecls({ shape, width: 200, height: 150, color: parseColor('#f00')!, color2: null })[3][1]).toBe('#ff0000');
    expect(validateBlob({ shape, width: 5, height: 100, color: parseColor('#f00')!, color2: null })).toMatch(/Width/);
  });
});
