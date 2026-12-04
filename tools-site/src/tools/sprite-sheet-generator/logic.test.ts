import { describe, expect, it } from 'vitest';
import { pack, validate, cssName, uniqueNames, toCss, toJson } from './logic';

const a = { name: 'a', w: 96, h: 64 };
const b = { name: 'b', w: 32, h: 16 };
const c = { name: 'c', w: 10, h: 80 };
const base = { columns: 2, padding: 0, uniform: false };

describe('pack', () => {
  it('row: widths add up, height is the tallest', () => {
    expect(pack([a, a], { ...base, layout: 'row' })).toMatchObject({ width: 192, height: 64 });
    const s = pack([a, b, c], { ...base, layout: 'row', padding: 2 });
    expect(s.frames.map((f) => [f.x, f.y])).toEqual([[0, 0], [98, 0], [132, 0]]);
    expect([s.width, s.height]).toEqual([142, 80]);
  });
  it('column with uniform cells', () => {
    const s = pack([a, b], { ...base, layout: 'column', uniform: true, padding: 4 });
    expect(s.frames.map((f) => f.y)).toEqual([0, 68]);
    expect([s.width, s.height]).toEqual([96, 132]);
  });
  it('grid uses the largest sprite as the cell', () => {
    const s = pack([a, b, c], { ...base, layout: 'grid', columns: 2, padding: 1 });
    expect(s.frames.map((f) => [f.x, f.y])).toEqual([[0, 0], [97, 0], [0, 81]]);
    expect([s.width, s.height]).toEqual([193, 161]);
  });
  it('grid columns are clamped to 1..count', () => {
    expect(pack([a, b], { ...base, layout: 'grid', columns: 10 })).toMatchObject({ width: 192, height: 64 });
    expect(pack([a, b], { ...base, layout: 'grid', columns: 0 })).toMatchObject({ width: 96, height: 128 });
    expect(pack([a, b], { ...base, layout: 'grid', columns: NaN })).toMatchObject({ width: 96 });
  });
  it('empty and junk padding', () => {
    expect(pack([], { ...base, layout: 'row' })).toEqual({ width: 0, height: 0, frames: [] });
    expect(pack([a], { ...base, layout: 'row', padding: -5 })).toMatchObject({ width: 96, height: 64 });
  });
});

describe('validate', () => {
  it('limits side and area', () => {
    expect(validate({ width: 192, height: 64, frames: [] })).toBeNull();
    expect(validate({ width: 20000, height: 10, frames: [] })).toMatch(/16384/);
    expect(validate({ width: 10000, height: 10000, frames: [] })).toMatch(/50 megapixels/);
  });
});

describe('names', () => {
  it('sanitises file names into CSS classes', () => {
    expect(cssName('My Icon@2x.png')).toBe('my-icon-2x');
    expect(cssName('Café.jpg')).toBe('cafe');
    expect(cssName('___.png')).toBe('___');
    expect(cssName('%%%.png')).toBe('sprite');
    expect(cssName('arrow_left.svg')).toBe('arrow_left');
  });
  it('makes names unique', () => {
    expect(uniqueNames(['a', 'a', 'b', 'a', 'a-2'])).toEqual(['a', 'a-2', 'b', 'a-3', 'a-2-2']);
  });
});

describe('output', () => {
  const sheet = pack([a, b], { ...base, layout: 'row', padding: 2 });
  it('CSS has negative offsets and 0 for the origin', () => {
    const css = toCss(sheet, 'sprites.png');
    expect(css).toContain('url("sprites.png")');
    expect(css).toContain('.sprite-a {\n  width: 96px;\n  height: 64px;\n  background-position: 0 0;\n}');
    expect(css).toContain('.sprite-b {\n  width: 32px;\n  height: 16px;\n  background-position: -98px 0;\n}');
  });
  it('JSON frame map', () => {
    expect(JSON.parse(toJson(sheet, 'sprites.png'))).toEqual({
      frames: { a: { x: 0, y: 0, w: 96, h: 64 }, b: { x: 98, y: 0, w: 32, h: 16 } },
      meta: { image: 'sprites.png', size: { w: 130, h: 64 } },
    });
  });
});
