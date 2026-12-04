import { describe, expect, it } from 'vitest';
import { fitRect, gifDelay, move, outputSize, repeatFor, samplePixels, validateDelay, validatePlays } from './logic';
import { encodeGif } from './encode';
import { decodeGif } from '../gif-frames/logic';

describe('sizing', () => {
  it('keeps the first image aspect ratio', () => {
    expect(outputSize(96, 64, 480)).toEqual({ w: 480, h: 320 });
    expect(outputSize(1920, 1080, 0)).toEqual({ w: 1000, h: 563 });
    expect(outputSize(100, 100, 5)).toEqual({ w: 16, h: 16 });
  });
  it('caps tall images at 1000 px high', () => {
    expect(outputSize(100, 400, 480)).toEqual({ w: 250, h: 1000 });
  });
  it('fits, fills or stretches', () => {
    expect(fitRect(200, 100, 100, 100, 'contain')).toEqual({ x: 0, y: 25, w: 100, h: 50 });
    expect(fitRect(200, 100, 100, 100, 'cover')).toEqual({ x: -50, y: 0, w: 200, h: 100 });
    expect(fitRect(200, 100, 100, 100, 'stretch')).toEqual({ x: 0, y: 0, w: 100, h: 100 });
  });
});

describe('timing and loops', () => {
  it('maps loop choices to the NETSCAPE repeat value', () => {
    expect(repeatFor('forever', 5)).toBe(0);
    expect(repeatFor('once', 5)).toBe(-1);
    expect(repeatFor('count', 1)).toBe(-1);
    expect(repeatFor('count', 3)).toBe(2);
    expect(repeatFor('count', 1e9)).toBe(65535);
  });
  it('validates delays and plays', () => {
    expect(validateDelay(500)).toBeNull();
    expect(validateDelay(10)).toMatch(/20 ms/);
    expect(validateDelay(70000)).toMatch(/60,000/);
    expect(validateDelay(NaN)).toMatch(/Enter/);
    expect(gifDelay(333)).toBe(330);
    expect(gifDelay(25)).toBe(30);
    expect(validatePlays(3)).toBeNull();
    expect(validatePlays(0)).toMatch(/1 or more/);
    expect(validatePlays(1.5)).toMatch(/whole/);
  });
});

describe('helpers', () => {
  it('samples pixels evenly across frames', () => {
    const a = new Uint8ClampedArray(4 * 4).fill(1), b = new Uint8ClampedArray(4 * 4).fill(2);
    const s = samplePixels([a, b], 4);
    expect(s.length).toBe(16);
    expect([s[0], s[15]]).toEqual([1, 2]);
    expect(samplePixels([a], 100).length).toBe(16);
  });
  it('moves items', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 2, -1)).toEqual([1, 3, 2]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});

describe('encodeGif', () => {
  const solid = (r: number, g: number, b: number) => {
    const px = new Uint8ClampedArray(4 * 3 * 4);
    for (let i = 0; i < 12; i++) px.set([r, g, b, 255], i * 4);
    return px;
  };
  for (const shared of [false, true]) {
    it(`writes a playable animation (${shared ? 'shared' : 'per-frame'} palette)`, () => {
      const bytes = encodeGif({ frames: [solid(255, 0, 0), solid(0, 0, 255)], w: 4, h: 3, delay: 250, repeat: 2, colors: 16, shared });
      expect(String.fromCharCode(...bytes.slice(0, 6))).toBe('GIF89a');
      const g = decodeGif(bytes);
      expect([g.width, g.height, g.frames.length, g.loop]).toEqual([4, 3, 2, 2]);
      expect(g.frames.map((f) => f.delay)).toEqual([250, 250]);
      expect([...g.frames[1].rgba.slice(0, 3)]).toEqual([0, 0, 255]);
    });
  }
  it('omits the loop extension when playing once', () => {
    const g = decodeGif(encodeGif({ frames: [solid(0, 0, 0)], w: 4, h: 3, delay: 100, repeat: -1, colors: 2, shared: false }));
    expect(g.loop).toBeNull();
  });
});
