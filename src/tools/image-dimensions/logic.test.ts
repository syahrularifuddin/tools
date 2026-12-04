import { describe, it, expect } from 'vitest';
import { aspect, megapixels, shape, displayed, printSize } from './logic';

describe('aspect', () => {
  it('reduces exactly', () => {
    expect(aspect(96, 64)).toEqual({ exact: '3:2', nearest: null });
    expect(aspect(1920, 1080)).toEqual({ exact: '16:9', nearest: null });
    expect(aspect(1080, 1350)).toEqual({ exact: '4:5', nearest: null });
    expect(aspect(500, 500)).toEqual({ exact: '1:1', nearest: null });
  });
  it('adds the nearest common ratio for awkward sizes', () => {
    expect(aspect(1366, 768)).toEqual({ exact: '683:384', nearest: '16:9' });
    expect(aspect(4032, 3023)).toEqual({ exact: '4032:3023', nearest: '4:3' });
    expect(aspect(3023, 4032).nearest).toBe('3:4');
    expect(aspect(1001, 997).nearest).toBe('1:1');
    expect(aspect(1000, 123).nearest).toBeNull();
  });
  it('junk', () => {
    expect(aspect(0, 10)).toEqual({ exact: '—', nearest: null });
    expect(aspect(NaN, 10)).toEqual({ exact: '—', nearest: null });
  });
});

describe('other facts', () => {
  it('megapixels', () => {
    expect(megapixels(4000, 3000)).toBe(12);
    expect(megapixels(96, 64)).toBe(0.006144);
  });
  it('shape', () => {
    expect(shape(2, 1)).toBe('Landscape');
    expect(shape(1, 2)).toBe('Portrait');
    expect(shape(3, 3)).toBe('Square');
  });
  it('displayed swaps for rotated orientations', () => {
    expect(displayed(4000, 3000, 6)).toEqual({ w: 3000, h: 4000 });
    expect(displayed(4000, 3000, 3)).toEqual({ w: 4000, h: 3000 });
    expect(displayed(4000, 3000, 9)).toEqual({ w: 4000, h: 3000 });
  });
  it('printSize at 300 dpi', () => {
    expect(printSize(3000, 2400, 300)).toEqual({ inch: '10 × 8 in', cm: '25.4 × 20.3 cm' });
  });
});
