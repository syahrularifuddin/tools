import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { baseDecls, buttonCss, stateContrast, validateButton, type ButtonInput } from './logic';

const c = (s: string) => parseColor(s)!;
const base: ButtonInput = {
  className: 'button', bg: c('#1d5cf0'), text: c('#fff'), hoverBg: c('#1748c4'), activeBg: c('#123a9e'), border: c('#000'), ring: c('#1d5cf0'),
  padX: 24, padY: 12, radius: 10, borderWidth: 0, fontSize: 16, fontWeight: 600, shadow: 'none',
};

describe('css button', () => {
  it('base declarations', () => {
    const d = Object.fromEntries(baseDecls(base));
    expect(d.padding).toBe('12px 24px');
    expect(d.border).toBe('0');
    expect(d['box-shadow']).toBe('none');
    expect(Object.fromEntries(baseDecls({ ...base, borderWidth: 2 })).border).toBe('2px solid #000000');
  });
  it('writes every state', () => {
    const out = buttonCss(base);
    expect(out).toContain('.button:hover {\n  background: #1748c4;\n}');
    expect(out).toContain('.button:active {\n  background: #123a9e;\n  transform: translateY(1px);\n}');
    expect(out).toContain('.button:focus-visible {\n  outline: 3px solid #1d5cf0;\n  outline-offset: 2px;\n}');
  });
  it('contrast per state', () => {
    const [n] = stateContrast(base);
    expect(n.state).toBe('Normal');
    expect(n.ratio).toBeGreaterThan(5.4);
    expect(n.ratio).toBeLessThan(5.6);
    expect(stateContrast({ ...base, bg: c('#fff') })[0].ratio).toBe(1);
  });
  it('validates', () => {
    expect(validateButton(base)).toBeNull();
    expect(validateButton({ ...base, className: '1btn' })).toMatch(/Class name/);
    expect(validateButton({ ...base, className: 'my btn' })).toMatch(/Class name/);
    expect(validateButton({ ...base, fontSize: 2 })).toMatch(/Font size/);
    expect(validateButton({ ...base, padX: NaN })).toMatch(/Horizontal padding/);
  });
});
