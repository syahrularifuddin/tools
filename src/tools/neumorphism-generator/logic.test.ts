import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { neumorphism, validateNeu, type NeuInput } from './logic';

const base: NeuInput = { base: parseColor('#e0e5ec')!, size: 200, radius: 40, distance: 18, intensity: 15, blur: 36, shape: 'flat', light: 'top-left' };
const get = (i: NeuInput) => Object.fromEntries(neumorphism(i).decls);

describe('neumorphism', () => {
  it('mixes 15% towards black and white (worked by hand)', () => {
    // 224·0.85 = 190.4 → be; 224 + 31·0.15 = 228.65 → e5
    const r = neumorphism(base);
    expect(r.dark).toBe('#bec3c9');
    expect(r.light).toBe('#e5e9ef');
    expect(get(base)['box-shadow']).toBe('18px 18px 36px #bec3c9, -18px -18px 36px #e5e9ef');
    expect(get(base).background).toBe('#e0e5ec');
  });
  it('follows the light direction', () => {
    expect(get({ ...base, light: 'bottom-right' })['box-shadow']).toBe('-18px -18px 36px #bec3c9, 18px 18px 36px #e5e9ef');
    expect(get({ ...base, light: 'top-right' })['box-shadow']).toMatch(/^-18px 18px/);
  });
  it('pressed is inset; concave and convex add a gradient', () => {
    expect(get({ ...base, shape: 'pressed' })['box-shadow']).toBe('inset 18px 18px 36px #bec3c9, inset -18px -18px 36px #e5e9ef');
    expect(get({ ...base, shape: 'concave' }).background).toMatch(/^linear-gradient\(145deg, #/);
    const cv = get({ ...base, shape: 'convex' }).background, cc = get({ ...base, shape: 'concave' }).background;
    expect(cv).not.toBe(cc);
  });
  it('caps the radius at half the size; zero distance is fine', () => {
    expect(get({ ...base, radius: 300, size: 100 })['border-radius']).toBe('50px');
    expect(get({ ...base, distance: 0 })['box-shadow']).toBe('0px 0px 36px #bec3c9, 0px 0px 36px #e5e9ef');
  });
  it('validates', () => {
    expect(validateNeu(base)).toBeNull();
    expect(validateNeu({ ...base, base: parseColor('rgb(0 0 0 / 0.5)')! })).toMatch(/opaque/);
    expect(validateNeu({ ...base, intensity: 0 })).toMatch(/Intensity/);
    expect(validateNeu({ ...base, size: NaN })).toMatch(/Size/);
  });
});
