import { describe, it, expect } from 'vitest';
import { kmeans, opaquePixels, paletteCode, slugName } from './logic';
import type { Img } from '../image-effects/ops';

const image = (px: number[][]): Img => ({ data: new Uint8ClampedArray(px.flat()), width: px.length, height: 1 });
const RED = [255, 0, 0, 255], BLUE = [0, 0, 255, 255];
/** 70 red and 30 blue pixels. */
const twoColour = () => opaquePixels(image([...Array(70).fill(RED), ...Array(30).fill(BLUE)]));

describe('kmeans', () => {
  it('finds both colours of a two-colour image with their shares', () => {
    const r = kmeans(twoColour(), 2);
    expect(r.map((s) => s.rgb)).toEqual([[255, 0, 0], [0, 0, 255]]);
    expect(r.map((s) => s.share)).toEqual([0.7, 0.3]);
  });
  it('asking for more colours than exist returns only the real ones', () => {
    expect(kmeans(twoColour(), 6)).toHaveLength(2);
  });
  it('k = 1 gives the mean colour', () => {
    expect(kmeans(twoColour(), 1)[0].rgb).toEqual([179, 0, 77]); // 0.7 × 255, 0.3 × 255
  });
  it('separates two clusters of near colours', () => {
    const px = opaquePixels(image([[250, 10, 10, 255], [240, 0, 5, 255], [10, 10, 240, 255], [0, 20, 250, 255]]));
    const r = kmeans(px, 2);
    expect(r.map((s) => s.share)).toEqual([0.5, 0.5]);
    expect(r.map((s) => s.rgb).sort()).toEqual([[245, 5, 8], [5, 15, 245]].sort());
  });
  it('is deterministic and handles empty input', () => {
    const px = opaquePixels(image(Array.from({ length: 50 }, (_, i) => [i * 5, 255 - i * 5, (i * 37) % 256, 255])));
    expect(kmeans(px, 4)).toEqual(kmeans(px, 4));
    expect(kmeans(new Float32Array(0), 4)).toEqual([]);
  });
  it('ignores transparent pixels', () => {
    expect(opaquePixels(image([RED, [0, 255, 0, 0], [0, 255, 0, 127]]))).toEqual(new Float32Array([255, 0, 0]));
  });
});

describe('paletteCode', () => {
  const hx = ['#112233', '#aabbcc'];
  it('formats', () => {
    expect(paletteCode(hx, 'css')).toBe(':root {\n  --color-1: #112233;\n  --color-2: #aabbcc;\n}');
    expect(paletteCode(hx, 'scss', 'Brand Main')).toBe('$brand-main-1: #112233;\n$brand-main-2: #aabbcc;');
    expect(paletteCode(hx, 'tailwind', 'brand')).toBe('@theme {\n  --color-brand-1: #112233;\n  --color-brand-2: #aabbcc;\n}');
    expect(paletteCode(hx, 'tailwind')).toBe('@theme {\n  --color-1: #112233;\n  --color-2: #aabbcc;\n}');
    expect(JSON.parse(paletteCode(hx, 'json'))).toEqual(hx);
    expect(paletteCode(hx, 'hex')).toBe('#112233\n#aabbcc');
  });
  it('slugName', () => {
    expect(slugName('  My Brand! ')).toBe('my-brand');
    expect(slugName('***')).toBe('color');
  });
});
