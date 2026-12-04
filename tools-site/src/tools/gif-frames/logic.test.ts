import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GIFEncoder } from 'gifenc';
import { decodeGif, frameName, interlaceRows, lzwDecode, playedDelay } from './logic';

// Hand-assembled LZW streams (min code size 2: clear = 4, end = 5, codes start at 3 bits, LSB first).
// [0,1,1,0]: codes 4,0,1,1 (3 bits), then 0,5 at 4 bits once the table reaches 8 entries.
const ZERO_ONE_ONE_ZERO = [0x44, 0x02, 0x05];
// [0,0,0]: codes 4,0,6,5; code 6 is the "KwKwK" case (defined by the code that uses it).
const THREE_ZEROS = [0x84, 0x0b];

/** A one-frame GIF89a built byte by byte. */
function tinyGif(lzw: number[], w: number, h: number, opts: { interlace?: boolean } = {}) {
  return new Uint8Array([
    ...'GIF89a'.split('').map((c) => c.charCodeAt(0)),
    w, 0, h, 0, 0x81, 0, 0, // global table of 4 colours
    0, 0, 0, 255, 255, 255, 255, 0, 0, 0, 0, 255,
    0x21, 0xf9, 4, 0, 10, 0, 0, 0, // GCE: delay 10 cs
    0x2c, 0, 0, 0, 0, w, 0, h, 0, opts.interlace ? 0x40 : 0,
    2, lzw.length, ...lzw, 0,
    0x3b,
  ]);
}

describe('lzwDecode', () => {
  it('decodes hand-built streams with code growth and KwKwK', () => {
    expect([...lzwDecode(new Uint8Array(ZERO_ONE_ONE_ZERO), 2, 4)]).toEqual([0, 1, 1, 0]);
    expect([...lzwDecode(new Uint8Array(THREE_ZEROS), 2, 3)]).toEqual([0, 0, 0]);
  });
  it('stops cleanly when data runs out', () => {
    expect([...lzwDecode(new Uint8Array([0x44]), 2, 4)]).toEqual([0, 0, 0, 0]);
    expect(lzwDecode(new Uint8Array(0), 2, 2).length).toBe(2);
  });
  it('rejects impossible code sizes', () => {
    expect(() => lzwDecode(new Uint8Array(1), 1, 1)).toThrow();
    expect(() => lzwDecode(new Uint8Array(1), 9, 1)).toThrow();
  });
  it('round-trips gifenc output through 12-bit codes and clear codes', () => {
    // Pseudo-random 256-colour indices fill the 4096-entry table several times over.
    const w = 120, h = 100, idx = new Uint8Array(w * h);
    let seed = 7;
    for (let i = 0; i < idx.length; i++) { seed = (seed * 1103515245 + 12345) >>> 0; idx[i] = (seed >>> 16) & 255; }
    const palette = Array.from({ length: 256 }, (_, i) => [i, 255 - i, (i * 7) & 255]);
    const enc = GIFEncoder();
    enc.writeFrame(idx, w, h, { palette });
    enc.finish();
    const gif = decodeGif(enc.bytes());
    const f = gif.frames[0].rgba;
    for (let i = 0; i < idx.length; i += 97) expect([f[i * 4], f[i * 4 + 1], f[i * 4 + 2], f[i * 4 + 3]]).toEqual([...palette[idx[i]], 255]);
  });
});

describe('decodeGif', () => {
  it('reads a hand-built GIF', () => {
    const g = decodeGif(tinyGif(ZERO_ONE_ONE_ZERO, 2, 2));
    expect([g.width, g.height, g.frames.length, g.version, g.loop]).toEqual([2, 2, 1, '89a', null]);
    expect(g.frames[0].delay).toBe(100);
    expect([...g.frames[0].rgba]).toEqual([0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255]);
  });
  it('de-interlaces rows', () => {
    expect(interlaceRows(10)).toEqual([0, 8, 4, 2, 6, 1, 3, 5, 7, 9]);
    expect(interlaceRows(1)).toEqual([0]);
    // 1×4 interlaced: stored rows are 0, 2, 1, 3; stream [0,1,1,0] puts 1s at rows 2 and 1.
    const g = decodeGif(tinyGif(ZERO_ONE_ONE_ZERO, 1, 4, { interlace: true }));
    expect([0, 1, 2, 3].map((r) => g.frames[0].rgba[r * 4])).toEqual([0, 255, 255, 0]);
  });
  it('reads the 3-frame test fixture', () => {
    const g = decodeGif(new Uint8Array(readFileSync('e2e/fixtures/sample.gif')));
    expect([g.width, g.height, g.frames.length, g.loop]).toEqual([48, 32, 3, 0]);
    expect(g.frames.map((f) => f.delay)).toEqual([200, 200, 200]);
    expect([...g.frames[1].rgba.slice(0, 4)]).toEqual([22, 163, 74, 255]);
  });

  const pal = [[255, 0, 0], [0, 0, 255]];
  const fill = (n: number, v: number) => new Uint8Array(n).fill(v);
  function animation(frames: { idx: Uint8Array; dispose: number; transparent?: boolean }[], repeat = 0) {
    const enc = GIFEncoder();
    for (const f of frames) enc.writeFrame(f.idx, 2, 1, { palette: pal, delay: 50, repeat, dispose: f.dispose, transparent: f.transparent, transparentIndex: 0 });
    enc.finish();
    return decodeGif(enc.bytes());
  }
  it('composites with disposal "none" and reads the loop count', () => {
    // Frame 2 is transparent at pixel 0 (index 0), so frame 1's red shows through.
    const g = animation([{ idx: fill(2, 1), dispose: 1 }, { idx: new Uint8Array([0, 1]), dispose: 1, transparent: true }], 3);
    expect(g.loop).toBe(3);
    expect([...g.frames[1].rgba]).toEqual([0, 0, 255, 255, 0, 0, 255, 255]);
    expect(g.frames[1].delay).toBe(50);
  });
  it('clears to transparent with disposal 2', () => {
    const g = animation([{ idx: fill(2, 1), dispose: 2 }, { idx: new Uint8Array([0, 1]), dispose: 1, transparent: true }]);
    expect([...g.frames[1].rgba]).toEqual([0, 0, 0, 0, 0, 0, 255, 255]);
  });
  it('restores the previous canvas with disposal 3', () => {
    const g = animation([
      { idx: new Uint8Array([1, 0]), dispose: 1 },
      { idx: new Uint8Array([1, 1]), dispose: 3 },
      { idx: fill(2, 0), dispose: 1, transparent: true },
    ]);
    expect([...g.frames[1].rgba]).toEqual([0, 0, 255, 255, 0, 0, 255, 255]);
    expect([...g.frames[2].rgba]).toEqual([0, 0, 255, 255, 255, 0, 0, 255]);
  });
  it('rejects non-GIF and empty input', () => {
    expect(() => decodeGif(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0]))).toThrow(/not a GIF/);
    expect(() => decodeGif(new TextEncoder().encode('GIF89a'))).toThrow(/truncated/);
    const noFrames = new Uint8Array([...tinyGif(ZERO_ONE_ONE_ZERO, 2, 2).slice(0, 25), 0x3b]);
    expect(() => decodeGif(noFrames)).toThrow(/No frames/);
  });
});

describe('helpers', () => {
  it('names frames and plays short delays at 100 ms', () => {
    expect(frameName('cat', 0, 3)).toBe('cat-frame-001.png');
    expect(frameName('cat', 1233, 1500)).toBe('cat-frame-1234.png');
    expect([playedDelay(0), playedDelay(10), playedDelay(20), playedDelay(500)]).toEqual([100, 100, 20, 500]);
  });
});
