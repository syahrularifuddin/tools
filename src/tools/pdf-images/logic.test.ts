import { describe, expect, it } from 'vitest';
import { toRGBA, imageName, isTiny, KIND } from './logic';

describe('toRGBA', () => {
  it('copies RGBA as is', () => {
    expect([...toRGBA(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), 2, 1, KIND.RGBA_32BPP)!]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it('adds opaque alpha to RGB', () => {
    expect([...toRGBA(new Uint8Array([10, 20, 30, 40, 50, 60]), 2, 1, KIND.RGB_24BPP)!]).toEqual([10, 20, 30, 255, 40, 50, 60, 255]);
  });
  it('unpacks 1 bpp rows padded to bytes (0 = black, 1 = white)', () => {
    // 3 × 2: row 1 bits 101 (byte 0b10100000), row 2 bits 010 (0b01000000)
    const px = toRGBA(new Uint8Array([0b10100000, 0b01000000]), 3, 2, KIND.GRAY_1BPP)!;
    const grey = [];
    for (let i = 0; i < px.length; i += 4) grey.push(px[i]);
    expect(grey).toEqual([255, 0, 255, 0, 255, 0]);
    expect(px[3]).toBe(255);
  });
  it('masks: set bits are transparent, clear bits black', () => {
    const px = toRGBA(new Uint8Array([0b10000000]), 2, 1, KIND.GRAY_1BPP, true)!;
    expect([...px]).toEqual([0, 0, 0, 0, 0, 0, 0, 255]);
  });
  it('9 px wide needs 2 bytes per row', () => {
    expect(toRGBA(new Uint8Array([0xff, 0x80]), 9, 1, KIND.GRAY_1BPP)!.length).toBe(36);
    expect(toRGBA(new Uint8Array([0xff]), 9, 1, KIND.GRAY_1BPP)).toBeNull();
  });
  it('rejects short data, bad sizes and unknown kinds', () => {
    expect(toRGBA(new Uint8Array(5), 2, 1, KIND.RGB_24BPP)).toBeNull();
    expect(toRGBA(new Uint8Array(4), 0, 1, KIND.RGBA_32BPP)).toBeNull();
    expect(toRGBA(new Uint8Array(4), 1.5, 1, KIND.RGBA_32BPP)).toBeNull();
    expect(toRGBA(new Uint8Array(4), 1, 1, 9)).toBeNull();
  });
});

describe('names and sizes', () => {
  it('names images by page and index', () => {
    expect(imageName('Report.PDF', 2, 12, 3)).toBe('Report-p02-img3.png');
    expect(imageName('a.pdf', 1, 1, 1)).toBe('a-p1-img1.png');
    expect(imageName('.pdf', 5, 100, 1)).toBe('document-p005-img1.png');
  });
  it('flags tiny images', () => {
    expect(isTiny(4, 100)).toBe(true);
    expect(isTiny(8, 8)).toBe(false);
  });
});
