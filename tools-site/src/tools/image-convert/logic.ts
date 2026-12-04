// Shared image maths for the B9 image tools: format sniffing, header dimensions, output naming,
// stepped downscaling. Pure: works on bytes and numbers only.

import { type InFormat, type OutFormat, MAX_PIXELS } from './formats';
export * from './formats';

const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
const u16be = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u16le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const i32le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
const u24le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

/** Identify an image by its first bytes (not its name or MIME type). */
export function detectFormat(b: Uint8Array): InFormat | null {
  if (b.length < 4) return null;
  if (b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (ascii(b, 0, 4) === 'GIF8') return 'gif';
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp';
  if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp') {
    const size = Math.min(u32be(b, 0), b.length);
    const brands: string[] = [];
    for (let i = 8; i + 4 <= size; i += 4) if (i !== 12) brands.push(ascii(b, i, 4));
    if (brands.some((x) => x === 'avif' || x === 'avis')) return 'avif';
    if (brands.some((x) => /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(x))) return 'heic';
    return null;
  }
  if (ascii(b, 0, 4) === 'II*\0' || ascii(b, 0, 4) === 'MM\0*') return 'tiff';
  if (b[0] === 0x42 && b[1] === 0x4d && b.length >= 26) return 'bmp';
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return 'ico';
  // SVG is text: skip a BOM and whitespace, then look for an <svg tag near the start.
  const text = String.fromCharCode(...b.subarray(0, 2048)).replace(/^﻿|^ï»¿/, '').trimStart();
  if (text.startsWith('<') && /<svg[\s>]/i.test(text)) return 'svg';
  return null;
}

export interface HeaderInfo { format: InFormat; width: number | null; height: number | null }

/** Format and pixel size from the header, without decoding. Width/height are null when not found in these bytes. */
export function readHeader(b: Uint8Array): HeaderInfo | null {
  const format = detectFormat(b);
  if (!format) return null;
  let width: number | null = null, height: number | null = null;
  const has = (n: number) => b.length >= n;
  if (format === 'png' && has(24) && ascii(b, 12, 4) === 'IHDR') { width = u32be(b, 16); height = u32be(b, 20); }
  else if (format === 'gif' && has(10)) { width = u16le(b, 6); height = u16le(b, 8); }
  else if (format === 'bmp' && has(26)) {
    if (i32le(b, 14) === 12) { width = u16le(b, 18); height = u16le(b, 20); }
    else { width = Math.abs(i32le(b, 18)); height = Math.abs(i32le(b, 22)); }
  } else if (format === 'webp' && has(30)) {
    const chunk = ascii(b, 12, 4);
    if (chunk === 'VP8X') { width = 1 + u24le(b, 24); height = 1 + u24le(b, 27); }
    else if (chunk === 'VP8 ') { width = u16le(b, 26) & 0x3fff; height = u16le(b, 28) & 0x3fff; }
    else if (chunk === 'VP8L' && b[20] === 0x2f) {
      width = 1 + (((b[22] & 0x3f) << 8) | b[21]);
      height = 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6));
    }
  } else if (format === 'jpeg') {
    const sof = jpegSof(b);
    if (sof) { width = sof.width; height = sof.height; }
  } else if (format === 'avif' || format === 'heic') {
    // ponytail: first 'ispe' box is taken as the primary image; a full ISOBMFF item walk would be exact.
    for (let i = 4; i + 16 <= b.length; i++) {
      if (b[i] === 0x69 && ascii(b, i, 4) === 'ispe') { width = u32be(b, i + 8); height = u32be(b, i + 12); break; }
    }
  } else if (format === 'ico' && has(8)) { width = b[6] || 256; height = b[7] || 256; }
  return { format, width: width || null, height: height || null };
}

/** Walk JPEG markers to the first SOF (frame header) and read the stored (unrotated) size. */
function jpegSof(b: Uint8Array): { width: number; height: number } | null {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: u16be(b, i + 5), width: u16be(b, i + 7) };
    if (m === 0xda || m === 0xd9) return null;
    i += 2 + u16be(b, i + 2);
  }
  return null;
}

/** "Keep format": what a decoded image is saved as when the user doesn't pick one. */
export function sameFormat(f: InFormat, avifOk = false): OutFormat {
  if (f === 'jpeg' || f === 'webp' || f === 'png') return f;
  if (f === 'avif') return avifOk ? 'avif' : 'png';
  return 'png';
}

/** Pixel-count guard; null when fine. */
export function sizeError(w: number, h: number): string | null {
  if (!(w > 0 && h > 0)) return 'This image has no size.';
  if (w * h > MAX_PIXELS) return `This image is ${Math.round(w * h / 1e6)} megapixels; the limit is ${MAX_PIXELS / 1e6}.`;
  return null;
}

/**
 * Intermediate sizes for a high-quality downscale: halve until the next halving would pass the
 * target, then the final size. A single smoothed draw from far larger sizes skips pixels (aliasing).
 */
export function downscaleSteps(sw: number, sh: number, tw: number, th: number): [number, number][] {
  const steps: [number, number][] = [];
  tw = Math.max(1, Math.round(tw)); th = Math.max(1, Math.round(th));
  let w = sw, h = sh;
  while (w / 2 >= tw && h / 2 >= th && w / 2 >= 1 && h / 2 >= 1 && steps.length < 16) {
    w = Math.round(w / 2); h = Math.round(h / 2);
    if (w === tw && h === th) break;
    steps.push([w, h]);
  }
  steps.push([tw, th]);
  return steps;
}

/** Size change as a signed fraction: 1000 -> 750 = -0.25. */
export const change = (before: number, after: number) => (before > 0 ? (after - before) / before : 0);
