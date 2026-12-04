import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { meshImage, meshCode, validate } from './logic';

const base = parseColor('#0f172a');
const pts = [
  { color: parseColor('#ff7ab6'), x: 10, y: 20, size: 50 },
  { color: parseColor('rgb(124 92 255 / 0.8)'), x: 80.5, y: 10, size: 55 },
];

describe('mesh gradient', () => {
  it('layers radial gradients', () => {
    expect(meshImage(pts)).toBe('radial-gradient(at 10% 20%, #ff7ab6 0px, transparent 50%), radial-gradient(at 80.5% 10%, rgba(124, 92, 255, 0.8) 0px, transparent 55%)');
  });
  it('writes paste-ready CSS', () => {
    expect(meshCode(base!, pts)).toBe(
      'background-color: #0f172a;\nbackground-image:\n  radial-gradient(at 10% 20%, #ff7ab6 0px, transparent 50%),\n  radial-gradient(at 80.5% 10%, rgba(124, 92, 255, 0.8) 0px, transparent 55%);');
  });
  it('validates', () => {
    expect(validate(base, pts)).toBeNull();
    expect(validate(null, pts)).toMatch(/base/);
    expect(validate(base, [])).toMatch(/at least/);
    expect(validate(base, [{ ...pts[0], color: null }])).toMatch(/Point 1/);
    expect(validate(base, [{ ...pts[0], x: 101 }])).toMatch(/X and Y/);
    expect(validate(base, [{ ...pts[0], size: 0 }])).toMatch(/size/);
    expect(validate(base, [{ ...pts[0], size: NaN }])).toMatch(/size/);
  });
});
