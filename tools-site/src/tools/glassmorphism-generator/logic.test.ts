import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { glassCode, glassStyles, validate, type Glass } from './logic';

const g: Glass = { tint: parseColor('#ffffff'), opacity: 20, blur: 12, saturation: 160, border: 30, radius: 16, shadow: true };

describe('glassmorphism', () => {
  it('writes the full declaration set', () => {
    expect(glassCode(g)).toBe([
      'background: rgba(255, 255, 255, 0.2);',
      'backdrop-filter: blur(12px) saturate(160%);',
      '-webkit-backdrop-filter: blur(12px) saturate(160%);',
      'border: 1px solid rgba(255, 255, 255, 0.3);',
      'border-radius: 16px;',
      'box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);',
    ].join('\n'));
  });
  it('drops neutral parts', () => {
    const code = glassCode({ ...g, saturation: 100, border: 0, radius: 0, shadow: false });
    expect(code).toBe('background: rgba(255, 255, 255, 0.2);\nbackdrop-filter: blur(12px);\n-webkit-backdrop-filter: blur(12px);\nborder-radius: 0;');
  });
  it('fully opaque tint becomes a hex', () => {
    expect(glassStyles({ ...g, tint: parseColor('#000'), opacity: 100 }).background).toBe('#000000');
  });
  it('validates ranges', () => {
    expect(validate(g)).toBeNull();
    expect(validate({ ...g, tint: null })).toMatch(/colour/);
    expect(validate({ ...g, opacity: 101 })).toMatch(/Fill opacity/);
    expect(validate({ ...g, blur: -1 })).toMatch(/Blur/);
    expect(validate({ ...g, saturation: NaN })).toMatch(/Saturation/);
  });
});
