import { describe, it, expect } from 'vitest';
import { EFFECTS, LOOKS, applyEffect, runEffect, effectState, paramsOf, suffixOf, specOf, hexRgb } from './logic';
import type { Img } from './ops';

const sample = (): Img => {
  const w = 8, h = 6, data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([(i * 37) % 256, (i * 91) % 256, (i * 13) % 256, 255], i * 4);
  return { data, width: w, height: h };
};

describe('effect registry', () => {
  it('every effect and look runs, keeps the size and gives finite bytes', () => {
    const a = sample();
    for (const e of EFFECTS) {
      const r = applyEffect(a, e.id, paramsOf(effectState(e.id), e.id), 0.5);
      expect([r.width, r.height, r.data.length]).toEqual([8, 6, a.data.length]);
    }
    for (const l of LOOKS) expect(applyEffect(a, 'filter', { look: l.value }).data.length).toBe(a.data.length);
  });
  it('flat state has every option and reads back per effect', () => {
    const s = effectState('blur');
    expect(s.effect).toBe('blur');
    expect(s.blur_radius).toBe(6);
    expect(paramsOf({ ...s, blur_radius: 3 }, 'blur')).toEqual({ radius: 3 });
    expect(effectState('nope').effect).toBe('filter');
    expect(specOf('nope').id).toBe('filter');
  });
  it('file suffixes', () => {
    const s = effectState('filter');
    expect(suffixOf(s, 'grayscale')).toBe('-grayscale');
    expect(suffixOf({ ...s, filter_look: 'noir' }, 'filter')).toBe('-noir');
    expect(suffixOf(s, 'cvd')).toBe('-deuteranopia');
  });
  it('strength 0 is the original, 100 the effect; junk options fall back', () => {
    const a = sample();
    expect(runEffect(a, 'invert', {}, 1, 0).data).toEqual(a.data);
    expect(runEffect(a, 'invert', {}, 1, 100).data).toEqual(applyEffect(a, 'invert', {}).data);
    expect(runEffect(a, 'invert', {}, 1, NaN).data).toEqual(applyEffect(a, 'invert', {}).data);
    expect(applyEffect(a, 'posterize', { levels: 'x' }).data).toEqual(applyEffect(a, 'posterize', { levels: 4 }).data);
    expect(applyEffect(a, 'posterize', { levels: 999 }).data).toEqual(applyEffect(a, 'posterize', { levels: 16 }).data);
  });
  it('pixel sizes scale with the preview', () => {
    const a = sample();
    // pixel art 8 px at scale 0.25 → 2 px blocks
    expect(applyEffect(a, 'pixelart', { size: 8, levels: 16 }, 0.25).data).toEqual(applyEffect(a, 'pixelart', { size: 2, levels: 16 }, 1).data);
  });
  it('hexRgb', () => {
    expect(hexRgb('#1e2a78')).toEqual([30, 42, 120]);
    expect(hexRgb('nope')).toEqual([0, 0, 0]);
  });
});
