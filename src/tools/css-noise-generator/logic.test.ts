import { describe, it, expect } from 'vitest';
import { parseColor } from '../color-tools/logic';
import { noiseDataUri, noiseDecls, noiseSvg, validateNoise, type NoiseInput } from './logic';

const base: NoiseInput = { base: parseColor('#1d5cf0')!, type: 'fractalNoise', frequency: 0.8, octaves: 4, opacity: 45, tile: 200, mono: true, blend: 'overlay' };

describe('noise', () => {
  it('writes a stitched turbulence tile', () => {
    const svg = noiseSvg(base);
    expect(svg).toContain("<feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/>");
    expect(svg).toContain("<feColorMatrix type='saturate' values='0'/>");
    expect(svg).toContain("opacity='0.45'");
    expect(svg).toContain("width='200' height='200'");
    expect(noiseSvg({ ...base, mono: false })).not.toContain('feColorMatrix');
  });
  it('the data URI decodes back to the SVG and has nothing that breaks url("…")', () => {
    const uri = noiseDataUri(base);
    expect(uri.startsWith('data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(uri.slice(19))).toBe(noiseSvg(base));
    expect(uri).not.toMatch(/["<>#\s]/);
  });
  it('declarations', () => {
    const d = Object.fromEntries(noiseDecls(base));
    expect(d['background-color']).toBe('#1d5cf0');
    expect(d['background-size']).toBe('200px 200px');
    expect(d['background-blend-mode']).toBe('overlay');
    expect(Object.fromEntries(noiseDecls({ ...base, blend: 'normal' }))['background-blend-mode']).toBeUndefined();
  });
  it('validates', () => {
    expect(validateNoise(base)).toBeNull();
    expect(validateNoise({ ...base, octaves: 2.5 })).toMatch(/whole/);
    expect(validateNoise({ ...base, octaves: 9 })).toMatch(/Octaves/);
    expect(validateNoise({ ...base, frequency: 0 })).toMatch(/Base frequency/);
    expect(validateNoise({ ...base, tile: NaN })).toMatch(/Tile size/);
  });
});
