// Lossless metadata removal: JPEG segments, PNG chunks and WebP chunks are dropped; the
// compressed image data is copied byte for byte. Other formats return null (the page re-encodes).
import { parseMetadata, jpegSegments, jpegEnd, pngChunks, riffChunks, type Segment } from '../image-metadata/logic';

export interface StripOptions { keepIcc: boolean; keepOrientation: boolean }
export interface StripResult { bytes: Uint8Array; removed: string[]; kept: string[] }

const cat = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const str = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

/** A big-endian TIFF block holding only an Orientation tag (26 bytes). */
export function orientationTiff(o: number): Uint8Array {
  return new Uint8Array([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0]);
}

let table: Uint32Array | null = null;
/** CRC-32 (ISO-HDLC), as PNG chunks use. */
export function crc32(b: Uint8Array): number {
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  }
  let c = 0xffffffff;
  for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const be32 = (n: number) => new Uint8Array([n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]);
const le32 = (n: number) => new Uint8Array([n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24]);

const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'sBIT', 'bKGD', 'hIST', 'pHYs', 'sPLT', 'acTL', 'fcTL', 'fdAT', 'cICP', 'mDCV', 'cLLI', 'mDCv', 'cLLi']);
const WEBP_KEEP = new Set(['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF']);

const describe = (s: Segment) => ({
  exif: 'EXIF: camera, settings, dates and GPS location', xmp: 'XMP: editing history, keywords, rights', iptc: 'IPTC: caption, creator, keywords',
  icc: 'Colour profile', comment: 'Comment', text: s.label, time: 'Modification time', other: s.label,
}[s.kind]);

/** Strip metadata without touching pixel data. Null for formats this can't do losslessly. */
export function stripMetadata(b: Uint8Array, o: StripOptions): StripResult | null {
  const md = parseMetadata(b);
  const removed: string[] = [], kept: string[] = [];
  const orient = o.keepOrientation && md.orientation !== 1 ? md.orientation : 0;
  const drop = (s: Segment) => !(s.kind === 'icc' && o.keepIcc);
  const note = (s: Segment) => { const d = describe(s); if (!removed.includes(d)) removed.push(d); };

  if (md.format === 'jpeg') {
    const { segs, sos } = jpegSegments(b);
    if (sos < 0) throw new Error('This JPEG is damaged: no image data was found.');
    const meta = new Map(md.segments.map((s) => [s.offset, s]));
    const parts: Uint8Array[] = [b.subarray(0, 2)];
    // The orientation-only APP1 goes right after the JFIF APP0 if there is one, else right after SOI.
    const app0 = segs.find((s) => s.marker === 0xe0);
    if (orient && !app0) parts.push(app1(orientationTiff(orient)));
    for (const s of segs) {
      const m = meta.get(s.offset);
      if (m && drop(m)) { note(m); continue; }
      if (m?.kind === 'icc' && !kept.includes('Colour profile')) kept.push('Colour profile');
      parts.push(b.subarray(s.offset, s.offset + s.length));
      if (orient && s === app0) parts.push(app1(orientationTiff(orient)));
    }
    const end = jpegEnd(b, sos);
    parts.push(b.subarray(sos, end));
    if (end < b.length) removed.push(`Data after the image (${b.length - end} bytes, e.g. extra pictures or depth maps)`);
    if (orient) kept.push('Orientation');
    return { bytes: cat(parts), removed, kept };
  }

  if (md.format === 'png') {
    const parts: Uint8Array[] = [b.subarray(0, 8)];
    const meta = new Map(md.segments.map((s) => [s.offset, s]));
    for (const c of pngChunks(b)) {
      const m = meta.get(c.offset);
      const ancillary = c.type[0] >= 'a' && c.type[0] <= 'z';
      const keep = m ? !drop(m) : PNG_KEEP.has(c.type) || !ancillary;
      if (!keep) { if (m) note(m); else removed.push(`Chunk "${c.type}"`); continue; }
      if (m?.kind === 'icc') kept.push('Colour profile');
      parts.push(b.subarray(c.offset, c.offset + c.length));
      if (c.type === 'IHDR' && orient) {
        const body = cat([str('eXIf'), orientationTiff(orient)]);
        parts.push(be32(body.length - 4), body, be32(crc32(body)));
        kept.push('Orientation');
      }
    }
    return { bytes: cat(parts), removed, kept };
  }

  if (md.format === 'webp') {
    const chunks = riffChunks(b);
    const vp8x = chunks[0]?.type === 'VP8X';
    const meta = new Map(md.segments.map((s) => [s.offset, s]));
    const parts: Uint8Array[] = [];
    let flags = 0;
    for (const c of chunks) {
      const m = meta.get(c.offset);
      const keep = m ? !drop(m) : WEBP_KEEP.has(c.type);
      if (!keep) { if (m) note(m); else removed.push(`Chunk "${c.type.trim()}"`); continue; }
      if (c.type === 'ICCP') { flags |= 0x20; kept.push('Colour profile'); }
      parts.push(b.subarray(c.offset, c.offset + c.length));
    }
    if (orient && vp8x) { const t = orientationTiff(orient); parts.push(str('EXIF'), le32(t.length), t); flags |= 0x08; kept.push('Orientation'); }
    if (vp8x) {
      // VP8X flags byte: keep animation (0x02) and alpha (0x10); set ICC/EXIF from what remains; XMP is gone.
      const first = parts[0] = parts[0].slice();
      first[8] = (first[8] & 0x12) | flags;
    }
    const body = cat(parts);
    return { bytes: cat([str('RIFF'), le32(body.length + 4), str('WEBP'), body]), removed, kept };
  }
  return null;
}

function app1(tiff: Uint8Array): Uint8Array {
  const len = tiff.length + 8;
  return cat([new Uint8Array([0xff, 0xe1, len >> 8, len & 255]), str('Exif\0\0'), tiff]);
}
