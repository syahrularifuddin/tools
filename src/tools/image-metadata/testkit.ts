// Test-only builders for metadata blocks (imported by logic.test.ts files, never by the page).
import { readFileSync } from 'node:fs';

export const fixture = (n: string) => new Uint8Array(readFileSync(new URL(`../../../e2e/fixtures/${n}`, import.meta.url)));
export const str = (s: string) => new Uint8Array([...s].map((c) => c.charCodeAt(0)));
export const utf8 = (s: string) => new TextEncoder().encode(s);
export const cat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
export const has = (hay: Uint8Array, needle: string) => {
  const n = str(needle);
  outer: for (let i = 0; i + n.length <= hay.length; i++) { for (let k = 0; k < n.length; k++) if (hay[i + k] !== n[k]) continue outer; return true; }
  return false;
};

export interface E { tag: number; type: 2 | 3 | 4 | 5 | 7; value: string | number[] }

/** A TIFF block with IFD0 and optional Exif and GPS sub-IFDs. Rationals are given as [n, d, n, d…]. */
export function buildTiff(ifd0: E[], exif: E[] = [], gps: E[] = [], le = true): Uint8Array {
  const buf = new Uint8Array(8192), v = new DataView(buf.buffer);
  let end = 8;
  buf[0] = buf[1] = le ? 0x49 : 0x4d;
  v.setUint16(2, 42, le);
  const enc = (e: E): { bytes: Uint8Array; count: number } => {
    if (e.type === 2) { const s = str(`${e.value}\0`); return { bytes: s, count: s.length }; }
    if (e.type === 7) { const s = typeof e.value === 'string' ? str(e.value) : new Uint8Array(e.value); return { bytes: s, count: s.length }; }
    const vals = e.value as number[];
    const size = e.type === 3 ? 2 : 4;
    const b = new Uint8Array(vals.length * size), dv = new DataView(b.buffer);
    vals.forEach((x, i) => (size === 2 ? dv.setUint16(i * 2, x, le) : dv.setUint32(i * 4, x, le)));
    return { bytes: b, count: e.type === 5 ? vals.length / 2 : vals.length };
  };
  const ifd = (entries: E[]) => {
    const off = end;
    end += 2 + entries.length * 12 + 4;
    v.setUint16(off, entries.length, le);
    entries.forEach((e, k) => {
      const p = off + 2 + k * 12, { bytes, count } = enc(e);
      v.setUint16(p, e.tag, le); v.setUint16(p + 2, e.type, le); v.setUint32(p + 4, count, le);
      if (bytes.length <= 4) buf.set(bytes, p + 8);
      else { v.setUint32(p + 8, end, le); buf.set(bytes, end); end += bytes.length + (bytes.length & 1); }
    });
    return off;
  };
  const extra: E[] = [];
  if (exif.length) extra.push({ tag: 0x8769, type: 4, value: [ifd(exif)] });
  if (gps.length) extra.push({ tag: 0x8825, type: 4, value: [ifd(gps)] });
  v.setUint32(4, ifd([...ifd0, ...extra]), le);
  return buf.slice(0, end);
}

export function jpegSeg(marker: number, data: Uint8Array): Uint8Array {
  return cat(new Uint8Array([0xff, marker, (data.length + 2) >> 8, (data.length + 2) & 255]), data);
}
export const exifApp1 = (tiff: Uint8Array) => jpegSeg(0xe1, cat(str('Exif\0\0'), tiff));

export function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const len = data.length;
  return cat(new Uint8Array([len >>> 24, (len >> 16) & 255, (len >> 8) & 255, len & 255]), str(type), data, new Uint8Array(4));
}
/** Insert chunks right after IHDR (8-byte signature + 25-byte IHDR). */
export const pngWith = (png: Uint8Array, ...chunks: Uint8Array[]) => cat(png.subarray(0, 33), ...chunks, png.subarray(33));

export function riffChunk(type: string, data: Uint8Array): Uint8Array {
  const len = data.length;
  return cat(str(type), new Uint8Array([len & 255, (len >> 8) & 255, (len >> 16) & 255, len >>> 24]), data, new Uint8Array(len & 1));
}
/** Append chunks to a VP8X WebP, set the flag bits and fix the RIFF size. */
export function webpWith(webp: Uint8Array, flags: number, ...chunks: Uint8Array[]): Uint8Array {
  const out = cat(webp, ...chunks);
  out[20] |= flags;
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  return out;
}
