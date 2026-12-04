import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { apca, apcaUse, contrastRatio, suggest, wcagChecks } from './logic';

const c = (s: string) => parseColor(s)!;

describe('WCAG 2 ratio and checks', () => {
  it('known pairs', () => {
    expect(contrastRatio(c('#000'), c('#fff'))).toBeCloseTo(21, 6);
    expect(contrastRatio(c('#767676'), c('#fff'))).toBeCloseTo(4.54, 2);
    expect(contrastRatio(c('#595959'), c('#fff'))).toBeCloseTo(7.0, 1);
    expect(contrastRatio(c('#949494'), c('#fff'))).toBeCloseTo(3.03, 2);
  });
  it('pass/fail thresholds use the unrounded ratio', () => {
    const at = (r: number) => Object.fromEntries(wcagChecks(r).map((x) => [x.id, x.pass]));
    expect(at(4.5)).toEqual({ 'aa-normal': true, 'aaa-normal': false, 'aa-large': true, 'aaa-large': true, ui: true });
    expect(at(4.499)['aa-normal']).toBe(false);
    expect(at(2.99)).toEqual({ 'aa-normal': false, 'aaa-normal': false, 'aa-large': false, 'aaa-large': false, ui: false });
    expect(Object.values(at(21)).every(Boolean)).toBe(true);
  });
});

describe('APCA', () => {
  it('matches published reference values', () => {
    expect(apca(c('#000'), c('#fff'))).toBeCloseTo(106.04, 1);
    expect(apca(c('#fff'), c('#000'))).toBeCloseTo(-107.88, 1);
    expect(apca(c('#888'), c('#fff'))).toBeCloseTo(63.06, 1);
    expect(apca(c('#fff'), c('#888'))).toBeCloseTo(-68.54, 1);
  });
  it('is zero for the same colour and gives guidance', () => {
    expect(apca(c('#777'), c('#777'))).toBe(0);
    expect(apcaUse(106)).toMatch(/body text/);
    expect(apcaUse(-50)).toMatch(/Headlines/);
    expect(apcaUse(5)).toBe('Too low for text');
  });
});

describe('suggest', () => {
  it('finds a nearby passing colour', () => {
    const fix = suggest(c('#999999'), c('#ffffff'), 4.5)!;
    expect(contrastRatio(fix, c('#fff'))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(fix, c('#fff'))).toBeLessThan(4.8);
  });
  it('returns the input when it already passes, null when impossible', () => {
    expect(suggest(c('#000'), c('#fff'), 7)).toEqual(c('#000'));
    expect(suggest(c('#777'), c('#777'), 21)).toBeNull();
  });
});
