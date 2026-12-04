import { describe, expect, it } from 'vitest';
import { combineLayout, ellipsize, fitContain, int, labelStrip, limitScale, scaleLayout, textOn, type Options } from './logic';

const base: Options = { mode: 'vertical', match: true, align: 'start', cols: 2, fit: 'contain', cell: 200, labels: true, gap: 0, pad: 0 };
const o = (x: Partial<Options>): Options => ({ ...base, ...x });

describe('combineLayout: stacks', () => {
  it('stitches two equal images top to bottom with no gap', () => {
    const l = combineLayout([{ w: 96, h: 64 }, { w: 96, h: 64 }], o({}));
    expect([l.W, l.H]).toEqual([96, 128]);
    expect(l.tiles).toEqual([{ i: 0, x: 0, y: 0, w: 96, h: 64 }, { i: 1, x: 0, y: 64, w: 96, h: 64 }]);
  });
  it('scales later images to the first width', () => {
    const l = combineLayout([{ w: 100, h: 50 }, { w: 200, h: 300 }], o({ gap: 10, pad: 5 }));
    expect(l.tiles[1]).toEqual({ i: 1, x: 5, y: 65, w: 100, h: 150 });
    expect([l.W, l.H]).toEqual([110, 5 + 50 + 10 + 150 + 5]);
  });
  it('keeps sizes and aligns when not matching', () => {
    const l = combineLayout([{ w: 100, h: 50 }, { w: 40, h: 20 }], o({ match: false, align: 'center' }));
    expect(l.W).toBe(100);
    expect(l.tiles[1]).toEqual({ i: 1, x: 30, y: 50, w: 40, h: 20 });
    expect(combineLayout([{ w: 40, h: 20 }, { w: 100, h: 50 }], o({ match: false, align: 'end' })).tiles[0].x).toBe(60);
  });
  it('stitches side by side matching heights', () => {
    const l = combineLayout([{ w: 96, h: 64 }, { w: 48, h: 128 }], o({ mode: 'horizontal', gap: 4 }));
    expect(l.tiles[1]).toEqual({ i: 1, x: 100, y: 0, w: 24, h: 64 });
    expect([l.W, l.H]).toEqual([124, 64]);
  });
  it('handles one image and junk numbers', () => {
    const l = combineLayout([{ w: 10, h: 20 }], o({ gap: NaN, pad: -4 }));
    expect([l.W, l.H]).toEqual([10, 20]);
    expect(combineLayout([], o({}))).toEqual({ W: 0, H: 0, tiles: [], labels: [] });
  });
});

describe('combineLayout: grids', () => {
  it('uses the first image as the cell and contains others', () => {
    const l = combineLayout([{ w: 100, h: 50 }, { w: 50, h: 50 }, { w: 100, h: 50 }], o({ mode: 'grid', cols: 2, gap: 10 }));
    expect([l.W, l.H]).toEqual([210, 110]);
    expect(l.tiles[1]).toEqual({ i: 1, x: 135, y: 0, w: 50, h: 50 });
    expect(l.tiles[2]).toEqual({ i: 2, x: 0, y: 60, w: 100, h: 50 });
  });
  it('cover fills the cell with a centred crop', () => {
    const l = combineLayout([{ w: 100, h: 50 }, { w: 50, h: 50 }], o({ mode: 'grid', fit: 'cover' }));
    expect(l.tiles[1]).toEqual({ i: 1, x: 100, y: 0, w: 100, h: 50, crop: { x: 0, y: 13, w: 50, h: 25 } });
  });
  it('never makes more columns than images', () => {
    expect(combineLayout([{ w: 10, h: 10 }], o({ mode: 'grid', cols: 5 })).W).toBe(10);
  });
  it('lays out a contact sheet with label strips', () => {
    const strip = labelStrip(200);
    expect(strip).toBe(25);
    const l = combineLayout([{ w: 96, h: 64 }, { w: 96, h: 64 }], o({ mode: 'sheet', cols: 4, gap: 16, pad: 24 }));
    expect([l.W, l.H]).toEqual([24 + 200 + 16 + 200 + 24, 24 + 200 + strip + 24]);
    expect(l.tiles[0]).toEqual({ i: 0, x: 24, y: 24 + 34, w: 200, h: 133 });
    expect(l.labels[1]).toEqual({ i: 1, x: 240, y: 224, w: 200, size: 14 });
    expect(combineLayout([{ w: 96, h: 64 }], o({ mode: 'sheet', labels: false, cell: 100 })).H).toBe(100);
  });
});

describe('fitContain', () => {
  it('centres and keeps the ratio', () => {
    expect(fitContain(200, 100, 100, 100)).toEqual({ x: 0, y: 25, w: 100, h: 50 });
    expect(fitContain(10, 10, 40, 20)).toEqual({ x: 10, y: 0, w: 20, h: 20 });
    expect(fitContain(10000, 1, 10, 10).h).toBe(1);
  });
});

describe('limits', () => {
  it('scales down huge canvases', () => {
    expect(limitScale(1000, 1000)).toBe(1);
    expect(limitScale(65534, 100)).toBeCloseTo(0.5, 6);
    expect(limitScale(10000, 10000)).toBeCloseTo(Math.sqrt(0.5), 6);
    expect(limitScale(0, 10)).toBe(1);
  });
  it('scales a layout', () => {
    const l = scaleLayout({ W: 200, H: 100, tiles: [{ i: 0, x: 10, y: 11, w: 3, h: 1 }], labels: [] }, 0.5);
    expect(l).toEqual({ W: 100, H: 50, tiles: [{ i: 0, x: 5, y: 6, w: 2, h: 1 }], labels: [] });
  });
  it('clamps integers', () => {
    expect(int(3.6, 1, 10, 2)).toBe(4);
    expect(int(NaN, 1, 10, 2)).toBe(2);
    expect(int(99, 1, 10, 2)).toBe(10);
  });
});

describe('ellipsize and textOn', () => {
  const m = (s: string) => s.length * 10;
  it('shortens with an ellipsis', () => {
    expect(ellipsize('photo.png', 100, m)).toBe('photo.png');
    expect(ellipsize('holiday-photo.png', 60, m)).toBe('holid…');
    expect(ellipsize('abc', 5, m)).toBe('');
  });
  it('picks readable text', () => {
    expect(textOn('#ffffff')).toBe('#1f2329');
    expect(textOn('#000000')).toBe('#f5f6f8');
    expect(textOn('junk')).toBe('#1f2329');
  });
});
