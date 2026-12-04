import { describe, it, expect } from 'vitest';
import { applyPattern, isUnique } from './logic';

const v = { name: 'IMG_0042.HEIC', index: 2, count: 12, width: 1280, height: 960 };

describe('applyPattern', () => {
  it('fills every token', () => {
    expect(applyPattern('{name}', v)).toBe('IMG_0042');
    expect(applyPattern('holiday-{n}', v)).toBe('holiday-03');
    expect(applyPattern('{name}_{w}x{h}', v)).toBe('IMG_0042_1280x960');
    expect(applyPattern('{N}-{NAME}', v)).toBe('03-IMG_0042');
  });
  it('pads to the batch size', () => {
    expect(applyPattern('{n}', { ...v, index: 0, count: 9 })).toBe('1');
    expect(applyPattern('{n}', { ...v, index: 0, count: 100 })).toBe('001');
  });
  it('replaces unsafe characters and trims dots/spaces', () => {
    expect(applyPattern('a/b:c*?"<>|d', v)).toBe('a-b-c------d');
    expect(applyPattern('  ..{name}..  ', v)).toBe('IMG_0042');
  });
  it('never returns an empty name', () => {
    expect(applyPattern('', v)).toBe('image-03');
    expect(applyPattern('...', v)).toBe('image-03');
  });
  it('isUnique', () => {
    expect(isUnique('{name}-small')).toBe(true);
    expect(isUnique('photo-{n}')).toBe(true);
    expect(isUnique('photo-{w}')).toBe(false);
  });
});
