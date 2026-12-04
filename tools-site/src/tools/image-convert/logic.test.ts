import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { detectFormat, readHeader, sameFormat, outName, sizeError, downscaleSteps, change } from './logic';

const fx = (n: string) => new Uint8Array(readFileSync(new URL(`../../../e2e/fixtures/${n}`, import.meta.url)));
const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));

describe('detectFormat / readHeader on the fixtures', () => {
  it.each([
    ['sample.png', 'png', 96, 64],
    ['sample.jpg', 'jpeg', 96, 64],
    ['large.jpg', 'jpeg', 800, 600],
    ['sample.webp', 'webp', 96, 64],
    ['sample.gif', 'gif', 48, 32],
    ['sample.bmp', 'bmp', 4, 2],
  ])('%s', (name, format, w, h) => {
    expect(readHeader(fx(name))).toEqual({ format, width: w, height: h });
  });
  it('sniffs SVG from text, ignoring a BOM and whitespace', () => {
    expect(detectFormat(fx('sample.svg'))).toBe('svg');
    expect(detectFormat(bytes([0xef, 0xbb, 0xbf], '\n  <?xml version="1.0"?><svg width="1">'))).toBe('svg');
    expect(readHeader(fx('sample.svg'))).toEqual({ format: 'svg', width: null, height: null });
  });
  it('rejects non-images', () => {
    expect(detectFormat(fx('sample.txt'))).toBeNull();
    expect(detectFormat(fx('sample.pdf'))).toBeNull();
    expect(detectFormat(fx('sample.zip'))).toBeNull();
    expect(detectFormat(new Uint8Array())).toBeNull();
    expect(readHeader(bytes('<html><body>'))).toBeNull();
  });
});

describe('synthetic headers', () => {
  it('AVIF and HEIC by ftyp brand, with ispe size', () => {
    const avif = bytes([0, 0, 0, 0x1c], 'ftypavif', [0, 0, 0, 0], 'avifmif1miaf', [0, 0, 0, 0x14], 'ispe', [0, 0, 0, 0], [0, 0, 0x0f, 0], [0, 0, 0x0a, 0x00]);
    expect(readHeader(avif)).toEqual({ format: 'avif', width: 3840, height: 2560 });
    expect(detectFormat(bytes([0, 0, 0, 0x18], 'ftypheic', [0, 0, 0, 0], 'mif1heic'))).toBe('heic');
    expect(detectFormat(bytes([0, 0, 0, 0x14], 'ftypmif1', [0, 0, 0, 0], 'avif'))).toBe('avif');
    expect(detectFormat(bytes([0, 0, 0, 0x14], 'ftypisom', [0, 0, 0, 0], 'mp41'))).toBeNull(); // MP4 video
  });
  it('WebP lossless (VP8L) and lossy (VP8) sizes', () => {
    // VP8L 300 x 200: 14-bit fields hold width-1 = 299 and height-1 = 199
    const w = 299, h = 199, bits = w | (h << 14);
    const vp8l = bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8L', [0, 0, 0, 0], [0x2f, bits & 255, (bits >> 8) & 255, (bits >> 16) & 255, (bits >>> 24) & 255], [0, 0, 0, 0, 0]);
    expect(readHeader(vp8l)).toEqual({ format: 'webp', width: 300, height: 200 });
    const vp8 = bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 ', [0, 0, 0, 0], [0, 0, 0], [0x9d, 0x01, 0x2a], [0x40, 0x01, 0xf0, 0x00], [0, 0]);
    expect(readHeader(vp8)).toEqual({ format: 'webp', width: 320, height: 240 });
  });
  it('TIFF and ICO', () => {
    expect(detectFormat(bytes('II*', [0]))).toBe('tiff');
    expect(detectFormat(bytes('MM', [0], '*'))).toBe('tiff');
    expect(readHeader(bytes([0, 0, 1, 0, 1, 0, 0, 0]))).toEqual({ format: 'ico', width: 256, height: 256 });
  });
  it('truncated JPEG still reports the format', () => {
    expect(readHeader(fx('sample.jpg').subarray(0, 40))).toEqual({ format: 'jpeg', width: null, height: null });
  });
});

describe('naming and formats', () => {
  it('outName', () => {
    expect(outName('photo.jpeg', 'webp')).toBe('photo.webp');
    expect(outName('my.holiday.PNG', 'jpeg', '-small')).toBe('my.holiday-small.jpg');
    expect(outName('noext', 'png')).toBe('noext.png');
    expect(outName('', 'png')).toBe('image.png');
  });
  it('sameFormat keeps web formats and falls back to PNG', () => {
    expect(sameFormat('jpeg')).toBe('jpeg');
    expect(sameFormat('webp')).toBe('webp');
    expect(sameFormat('gif')).toBe('png');
    expect(sameFormat('bmp')).toBe('png');
    expect(sameFormat('svg')).toBe('png');
    expect(sameFormat('avif')).toBe('png');
    expect(sameFormat('avif', true)).toBe('avif');
  });
  it('sizeError caps at 50 megapixels', () => {
    expect(sizeError(8000, 6000)).toBeNull();
    expect(sizeError(10000, 6000)).toMatch(/60 megapixels/);
    expect(sizeError(0, 10)).toMatch(/no size/);
  });
  it('change', () => {
    expect(change(1000, 750)).toBe(-0.25);
    expect(change(0, 10)).toBe(0);
  });
});

describe('downscaleSteps', () => {
  it('halves until the next halving would pass the target', () => {
    expect(downscaleSteps(4000, 3000, 500, 375)).toEqual([[2000, 1500], [1000, 750], [500, 375]]);
    expect(downscaleSteps(4000, 3000, 600, 450)).toEqual([[2000, 1500], [1000, 750], [600, 450]]);
  });
  it('one step for small changes and enlargements', () => {
    expect(downscaleSteps(100, 100, 80, 80)).toEqual([[80, 80]]);
    expect(downscaleSteps(100, 50, 400, 200)).toEqual([[400, 200]]);
    expect(downscaleSteps(10, 10, 0.2, 0.2)).toEqual([[5, 5], [3, 3], [2, 2], [1, 1]]);
  });
});
