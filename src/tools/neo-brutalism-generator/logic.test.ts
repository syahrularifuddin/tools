import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { brutalCss, brutalDecls, brutalShadow, validateBrutal, type BrutalInput } from './logic';

const c = (s: string) => parseColor(s)!;
const base: BrutalInput = { fill: c('#ffde59'), border: c('#000'), shadow: c('#000'), borderWidth: 3, offsetX: 6, offsetY: 6, radius: 8, element: 'card' };

describe('neo-brutalism', () => {
  it('builds hard shadow and border', () => {
    expect(brutalShadow(base)).toBe('6px 6px 0 0 #000000');
    const d = Object.fromEntries(brutalDecls(base));
    expect(d.border).toBe('3px solid #000000');
    expect(d['border-radius']).toBe('8px');
    expect(d.color).toBe('#000000');
  });
  it('picks white text on a dark fill', () => {
    expect(Object.fromEntries(brutalDecls({ ...base, fill: c('#1a1a2e') })).color).toBe('#ffffff');
  });
  it('negative offsets and translucent shadows', () => {
    expect(brutalShadow({ ...base, offsetX: -4, offsetY: 0, shadow: c('rgb(0 0 0 / .5)') })).toBe('-4px 0px 0 0 rgba(0, 0, 0, 0.5)');
  });
  it('buttons get press and focus rules', () => {
    const out = brutalCss({ ...base, element: 'button' });
    expect(out).toContain('.brutal-button:active {\n  transform: translate(6px, 6px);\n  box-shadow: none;\n}');
    expect(out).toContain(':focus-visible');
    expect(brutalCss(base)).not.toContain(':active');
  });
  it('validates', () => {
    expect(validateBrutal(base)).toBeNull();
    expect(validateBrutal({ ...base, fill: c('transparent') })).toMatch(/opaque/);
    expect(validateBrutal({ ...base, offsetX: 99 })).toMatch(/Shadow X/);
    expect(validateBrutal({ ...base, borderWidth: NaN })).toMatch(/Border width/);
  });
});
