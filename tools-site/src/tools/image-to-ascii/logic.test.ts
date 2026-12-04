import { describe, it, expect } from 'vitest';
import { toAscii, rowsFor, runs, asciiHtml, escapeHtml, RAMPS } from './logic';
import type { Img } from '../image-effects/ops';

const row = (px: number[][]): Img => ({ data: new Uint8ClampedArray(px.flat()), width: px.length, height: 1 });
const W = [255, 255, 255, 255], K = [0, 0, 0, 255], G = [128, 128, 128, 255], T = [0, 0, 0, 0];

describe('toAscii', () => {
  it('white is a space, black the densest character, grey in the middle', () => {
    expect(toAscii(row([W, G, K]), RAMPS.standard).lines).toEqual([' =@']);
  });
  it('invert swaps the ramp; transparent is background either way', () => {
    expect(toAscii(row([W, K, T]), RAMPS.standard, true).lines).toEqual(['@  ']);
    expect(toAscii(row([T]), RAMPS.standard).lines).toEqual([' ']);
  });
  it('multi-byte ramps work per code point', () => {
    expect(toAscii(row([W, G, K]), RAMPS.blocks).lines).toEqual([' ▒█']);
  });
  it('empty ramp falls back; keeps colours per cell', () => {
    const a = toAscii(row([[10, 20, 30, 255]]), '');
    expect(a.lines[0]).toHaveLength(1);
    expect(a.colors).toEqual([[[10, 20, 30]]]);
  });
  it('rowsFor halves the height for character shape', () => {
    expect(rowsFor(80, 96, 64)).toBe(27);
    expect(rowsFor(10, 0, 10)).toBe(50);
    expect(rowsFor(1, 1000, 1)).toBe(1);
  });
});

describe('HTML output is escaped', () => {
  it('escapes markup characters from a custom ramp', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    const art = toAscii(row([W, K]), ' <');
    const html = asciiHtml(art, { title: '<script>x</script>' });
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;');
    expect(html).toContain('<title>&lt;script&gt;x&lt;/script&gt;</title>');
  });
  it('ignores a background that is not a hex colour', () => {
    expect(asciiHtml({ lines: ['a'], colors: [[[0, 0, 0]]] }, { background: 'red;x:url(y)' })).toContain('background:#ffffff');
  });
  it('runs merge equal colours and swallow spaces', () => {
    expect(runs('ab c', [[0, 0, 0], [1, 1, 1], [9, 9, 9], [200, 0, 0]])).toEqual([
      { text: 'ab ', color: 'rgb(0,0,0)' }, { text: 'c', color: 'rgb(200,0,0)' },
    ]);
  });
});
