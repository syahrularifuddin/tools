// Our own metadata reader: JPEG (APP1 EXIF/XMP, APP13 IPTC, APP2 ICC, COM), PNG (eXIf, tEXt, iTXt,
// zTXt, tIME, pHYs, iCCP) and WebP (EXIF, XMP, ICCP chunks). EXIF is TIFF: IFD0, Exif, GPS, Interop,
// IFD1. Pure: takes bytes, returns plain data. Never throws on damaged files; it reads what it can.
import { detectFormat, type InFormat } from '../image-convert/logic';

export interface Tag { group: string; id: number; name: string; value: string }
export interface Segment { kind: 'exif' | 'xmp' | 'iptc' | 'icc' | 'comment' | 'text' | 'time' | 'other'; label: string; offset: number; length: number }
export interface Gps { lat: number; lon: number; alt: number | null }
export interface Metadata {
  format: InFormat | null;
  tags: Tag[];             // EXIF / TIFF tags
  gps: Gps | null;
  orientation: number;     // 1..8, 1 when absent
  xmp: string | null;
  xmpProps: { name: string; value: string }[];
  iptc: { name: string; value: string }[];
  text: { name: string; value: string }[]; // PNG text chunks, JPEG comments, misc.
  segments: Segment[];     // where metadata lives in the file
}

const dec = new TextDecoder('utf-8');
const latin1 = (b: Uint8Array) => { let s = ''; for (const c of b) s += String.fromCharCode(c); return s; };
const ascii = (b: Uint8Array, at: number, n: number) => latin1(b.subarray(at, at + n));
const u16be = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u32le = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const clean = (s: string) => s.replace(/\0+$/, '').replace(/\0/g, ' ').trim();

/* ---------- container walkers (also used by remove-metadata) ---------- */

export interface JpegSeg { marker: number; offset: number; length: number; data: Uint8Array }

/**
 * JPEG segments before the image data, in order. `offset`/`length` span the whole segment incl. the
 * FFxx marker. Stops at SOS; `sos` is the offset of the first SOS marker, -1 if not found.
 */
export function jpegSegments(b: Uint8Array): { segs: JpegSeg[]; sos: number } {
  const segs: JpegSeg[] = [];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) break;
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xda) return { segs, sos: i };
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    if (m === 0xd9) break;
    const len = u16be(b, i + 2);
    if (len < 2 || i + 2 + len > b.length) break;
    segs.push({ marker: m, offset: i, length: len + 2, data: b.subarray(i + 4, i + 2 + len) });
    i += 2 + len;
  }
  return { segs, sos: -1 };
}

/** Offset just past the EOI marker, scanning entropy-coded data and any later segments (progressive). */
export function jpegEnd(b: Uint8Array, sos: number): number {
  let i = sos;
  while (i + 1 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xd9) return i + 2;
    if (m === 0x00 || m === 0xff || (m >= 0xd0 && m <= 0xd7)) { i += m === 0xff ? 1 : 2; continue; }
    // A marker segment between scans (DHT, SOS, DQT…): skip its header, then keep scanning.
    if (i + 4 > b.length) break;
    i += 2 + u16be(b, i + 2);
  }
  return b.length;
}

export interface Chunk { type: string; offset: number; length: number; data: Uint8Array }

/** PNG chunks: offset/length span length+type+data+CRC. */
export function pngChunks(b: Uint8Array): Chunk[] {
  const out: Chunk[] = [];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = u32be(b, i), type = ascii(b, i + 4, 4);
    if (i + 12 + len > b.length) break;
    out.push({ type, offset: i, length: 12 + len, data: b.subarray(i + 8, i + 8 + len) });
    i += 12 + len;
    if (type === 'IEND') break;
  }
  return out;
}

/** RIFF/WebP chunks after the 12-byte header: offset/length span header + data + pad byte. */
export function riffChunks(b: Uint8Array): Chunk[] {
  const out: Chunk[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const type = ascii(b, i, 4), len = u32le(b, i + 4);
    const total = 8 + len + (len & 1);
    if (i + 8 + len > b.length) break;
    out.push({ type, offset: i, length: Math.min(total, b.length - i), data: b.subarray(i + 8, i + 8 + len) });
    i += total;
  }
  return out;
}

/* ---------- TIFF / EXIF ---------- */

const T = (names: Record<number, string>) => names;
const IFD0 = T({
  0x0100: 'Image width', 0x0101: 'Image height', 0x0102: 'Bits per sample', 0x0103: 'Compression', 0x0106: 'Photometric interpretation',
  0x010e: 'Image description', 0x010f: 'Camera make', 0x0110: 'Camera model', 0x0112: 'Orientation', 0x0115: 'Samples per pixel',
  0x011a: 'X resolution', 0x011b: 'Y resolution', 0x0128: 'Resolution unit', 0x0131: 'Software', 0x0132: 'Date modified',
  0x013b: 'Artist', 0x013c: 'Host computer', 0x0201: 'Thumbnail offset', 0x0202: 'Thumbnail length', 0x0213: 'YCbCr positioning',
  0x8298: 'Copyright', 0x8769: 'Exif IFD', 0x8825: 'GPS IFD', 0x9c9b: 'Title (Windows)', 0x9c9c: 'Comment (Windows)',
  0x9c9d: 'Author (Windows)', 0x9c9e: 'Keywords (Windows)', 0x9c9f: 'Subject (Windows)', 0x4746: 'Rating',
});
const EXIF = T({
  0x829a: 'Exposure time', 0x829d: 'F-number', 0x8822: 'Exposure program', 0x8827: 'ISO', 0x8830: 'Sensitivity type',
  0x9000: 'Exif version', 0x9003: 'Date taken', 0x9004: 'Date digitized', 0x9010: 'Time zone', 0x9011: 'Time zone (taken)',
  0x9012: 'Time zone (digitized)', 0x9101: 'Components configuration', 0x9201: 'Shutter speed (APEX)', 0x9202: 'Aperture (APEX)',
  0x9203: 'Brightness', 0x9204: 'Exposure compensation', 0x9205: 'Max aperture (APEX)', 0x9206: 'Subject distance', 0x9207: 'Metering mode',
  0x9208: 'Light source', 0x9209: 'Flash', 0x920a: 'Focal length', 0x9214: 'Subject area', 0x927c: 'Maker note', 0x9286: 'User comment',
  0x9290: 'Subsec time', 0x9291: 'Subsec time (taken)', 0x9292: 'Subsec time (digitized)', 0xa000: 'FlashPix version',
  0xa001: 'Colour space', 0xa002: 'Pixel width', 0xa003: 'Pixel height', 0xa005: 'Interop IFD', 0xa20e: 'Focal plane X resolution',
  0xa20f: 'Focal plane Y resolution', 0xa210: 'Focal plane resolution unit', 0xa217: 'Sensing method', 0xa300: 'File source',
  0xa301: 'Scene type', 0xa401: 'Custom rendered', 0xa402: 'Exposure mode', 0xa403: 'White balance', 0xa404: 'Digital zoom',
  0xa405: 'Focal length (35 mm)', 0xa406: 'Scene capture type', 0xa407: 'Gain control', 0xa408: 'Contrast', 0xa409: 'Saturation',
  0xa40a: 'Sharpness', 0xa40c: 'Subject distance range', 0xa420: 'Image unique ID', 0xa430: 'Camera owner', 0xa431: 'Camera serial number',
  0xa432: 'Lens specification', 0xa433: 'Lens make', 0xa434: 'Lens model', 0xa435: 'Lens serial number',
});
const GPS = T({
  0x00: 'GPS version', 0x01: 'Latitude ref', 0x02: 'Latitude', 0x03: 'Longitude ref', 0x04: 'Longitude', 0x05: 'Altitude ref',
  0x06: 'Altitude', 0x07: 'GPS time (UTC)', 0x08: 'Satellites', 0x09: 'GPS status', 0x0a: 'Measure mode', 0x0b: 'DOP',
  0x0c: 'Speed ref', 0x0d: 'Speed', 0x0e: 'Track ref', 0x0f: 'Track', 0x10: 'Image direction ref', 0x11: 'Image direction',
  0x12: 'Map datum', 0x13: 'Destination latitude ref', 0x14: 'Destination latitude', 0x15: 'Destination longitude ref',
  0x16: 'Destination longitude', 0x17: 'Destination bearing ref', 0x18: 'Destination bearing', 0x1b: 'Processing method',
  0x1c: 'Area information', 0x1d: 'GPS date', 0x1e: 'Differential', 0x1f: 'Horizontal error',
});
const INTEROP = T({ 0x0001: 'Interop index', 0x0002: 'Interop version' });

const ENUMS: Record<string, Record<number, string>> = {
  Orientation: { 1: 'Normal', 2: 'Mirrored', 3: 'Rotated 180°', 4: 'Mirrored vertically', 5: 'Mirrored, rotated 90° CCW', 6: 'Rotated 90° CW', 7: 'Mirrored, rotated 90° CW', 8: 'Rotated 90° CCW' },
  'Resolution unit': { 1: 'None', 2: 'inches', 3: 'cm' },
  'Exposure program': { 0: 'Not defined', 1: 'Manual', 2: 'Program', 3: 'Aperture priority', 4: 'Shutter priority', 5: 'Creative', 6: 'Action', 7: 'Portrait', 8: 'Landscape' },
  'Metering mode': { 0: 'Unknown', 1: 'Average', 2: 'Centre-weighted', 3: 'Spot', 4: 'Multi-spot', 5: 'Pattern', 6: 'Partial', 255: 'Other' },
  'Colour space': { 1: 'sRGB', 2: 'Adobe RGB', 0xffff: 'Uncalibrated' },
  'White balance': { 0: 'Auto', 1: 'Manual' },
  'Exposure mode': { 0: 'Auto', 1: 'Manual', 2: 'Auto bracket' },
  'Scene capture type': { 0: 'Standard', 1: 'Landscape', 2: 'Portrait', 3: 'Night' },
  'Altitude ref': { 0: 'Above sea level', 1: 'Below sea level' },
  Compression: { 1: 'Uncompressed', 6: 'JPEG (old-style)', 7: 'JPEG', 8: 'Deflate', 32773: 'PackBits' },
};

type Raw = number[] | string | Uint8Array;
const SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

/** Parse a TIFF block (EXIF payload). Returns tags with raw values for the summary. */
export function parseTiff(b: Uint8Array): { tags: Tag[]; raw: Map<string, Raw> } {
  const tags: Tag[] = [], raw = new Map<string, Raw>();
  if (b.length < 8) return { tags, raw };
  const le = b[0] === 0x49 && b[1] === 0x49;
  if (!le && !(b[0] === 0x4d && b[1] === 0x4d)) return { tags, raw };
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (o: number) => v.getUint16(o, le), u32 = (o: number) => v.getUint32(o, le);
  if (u16(2) !== 42) return { tags, raw };
  const seen = new Set<number>();

  const read = (type: number, count: number, at: number): Raw => {
    if (type === 2) return clean(latin1(b.subarray(at, at + count)));
    if (type === 7 || (type === 1 && count > 64)) return b.subarray(at, at + count);
    const out: number[] = [];
    for (let k = 0; k < Math.min(count, 256); k++) {
      const o = at + k * SIZES[type];
      switch (type) {
        case 1: out.push(v.getUint8(o)); break;
        case 3: out.push(u16(o)); break;
        case 4: out.push(u32(o)); break;
        case 5: { const d = u32(o + 4); out.push(d ? u32(o) / d : 0); break; }
        case 6: out.push(v.getInt8(o)); break;
        case 8: out.push(v.getInt16(o, le)); break;
        case 9: out.push(v.getInt32(o, le)); break;
        case 10: { const d = v.getInt32(o + 4, le); out.push(d ? v.getInt32(o, le) / d : 0); break; }
        case 11: out.push(v.getFloat32(o, le)); break;
        case 12: out.push(v.getFloat64(o, le)); break;
      }
    }
    return out;
  };

  const walk = (off: number, group: string, names: Record<number, string>): number => {
    if (seen.has(off) || off < 8 || off + 2 > b.length) return 0;
    seen.add(off);
    const n = u16(off);
    if (n > 1000 || off + 2 + n * 12 > b.length) return 0;
    for (let e = 0; e < n; e++) {
      const p = off + 2 + e * 12;
      const id = u16(p), type = u16(p + 2), count = u32(p + 4);
      if (type < 1 || type > 12) continue;
      const size = SIZES[type] * count;
      const at = size <= 4 ? p + 8 : u32(p + 8);
      if (at + size > b.length) continue;
      const value = read(type, count, at);
      if (id === 0x8769 || id === 0x8825 || id === 0xa005) {
        const sub = (value as number[])[0];
        if (id === 0x8769) walk(sub, 'Exif', EXIF);
        else if (id === 0x8825) walk(sub, 'GPS', GPS);
        else walk(sub, 'Interop', INTEROP);
        continue;
      }
      const name = names[id] ?? `Tag 0x${id.toString(16).padStart(4, '0')}`;
      raw.set(`${group}:${name}`, value);
      tags.push({ group, id, name, value: show(name, value, id) });
    }
    return off + 2 + n * 12 + 4 <= b.length ? u32(off + 2 + n * 12) : 0;
  };

  const next = walk(u32(4), 'Image', IFD0);
  if (next) walk(next, 'Thumbnail', IFD0);
  return { tags, raw };
}

const num = (n: number, d = 2) => String(Math.round(n * 10 ** d) / 10 ** d);

function show(name: string, v: Raw, id: number): string {
  if (typeof v === 'string') return v;
  if (v instanceof Uint8Array) {
    if (name === 'Maker note') return `${v.length} bytes (manufacturer data, not decoded)`;
    if (name === 'User comment') return clean(latin1(v.subarray(8))) || '(empty)';
    if (/version/i.test(name) && v.length === 4) return latin1(v);
    if (id >= 0x9c9b && id <= 0x9c9f) return clean(new TextDecoder('utf-16le').decode(v));
    if (v.length <= 8) return [...v].join(' ');
    return `${v.length} bytes`;
  }
  if (id >= 0x9c9b && id <= 0x9c9f) return clean(new TextDecoder('utf-16le').decode(new Uint8Array(v)));
  const n = v[0];
  if (v.length === 1 && ENUMS[name]?.[n] !== undefined) return ENUMS[name][n];
  switch (name) {
    case 'Exposure time': return n >= 1 || n <= 0 ? `${num(n, 2)} s` : `1/${Math.round(1 / n)} s`;
    case 'F-number': return `f/${num(n, 1)}`;
    case 'Focal length': return `${num(n, 1)} mm`;
    case 'Focal length (35 mm)': return `${n} mm`;
    case 'Exposure compensation': return `${n > 0 ? '+' : ''}${num(n, 2)} EV`;
    case 'Flash': return n & 1 ? 'Fired' : 'Did not fire';
    case 'Latitude': case 'Longitude': case 'Destination latitude': case 'Destination longitude':
      return v.length === 3 ? `${num(v[0], 6)}° ${num(v[1], 6)}′ ${num(v[2], 4)}″` : v.map((x) => num(x, 6)).join(', ');
    case 'Altitude': return `${num(n, 1)} m`;
    case 'GPS time (UTC)': return v.length === 3 ? v.map((x, i) => (i < 2 ? String(Math.floor(x)).padStart(2, '0') : num(x, 2).padStart(2, '0'))).join(':') : v.join(':');
    case 'GPS version': return v.join('.');
    case 'Lens specification': return v.length === 4 ? `${num(v[0], 1)}–${num(v[1], 1)} mm f/${num(v[2], 1)}–${num(v[3], 1)}` : v.map((x) => num(x)).join(', ');
    case 'X resolution': case 'Y resolution': return num(n, 2);
  }
  return v.length > 16 ? `${v.slice(0, 16).map((x) => num(x, 4)).join(', ')}…` : v.map((x) => num(x, 4)).join(', ');
}

/** Degrees, minutes, seconds + ref (N/S/E/W) to signed decimal degrees. */
export function dmsToDecimal(dms: number[], ref: string): number | null {
  if (!dms.length || dms.some((x) => !Number.isFinite(x))) return null;
  const d = (dms[0] ?? 0) + (dms[1] ?? 0) / 60 + (dms[2] ?? 0) / 3600;
  return /^[SW]/i.test(ref) ? -d : d;
}

/** "6.200000° S, 106.816667° E" style text, plus the plain "lat, lon" pair for maps apps. */
export function formatGps(g: Gps): { pair: string; dms: string } {
  const one = (v: number, pos: string, neg: string) => {
    const t = Math.round(Math.abs(v) * 36000); // tenths of an arcsecond, so 59.96″ never shows as 60.0″
    const d = Math.floor(t / 36000), m = Math.floor((t % 36000) / 600), s = (t % 600) / 10;
    return `${d}°${m}′${s.toFixed(1)}″ ${v < 0 ? neg : pos}`;
  };
  return { pair: `${g.lat.toFixed(6)}, ${g.lon.toFixed(6)}`, dms: `${one(g.lat, 'N', 'S')} ${one(g.lon, 'E', 'W')}` };
}

/* ---------- XMP and IPTC ---------- */

/** Simple XMP properties: attributes (prefix:Name="…") and elements with text or rdf:li lists. */
export function xmpProps(xml: string): { name: string; value: string }[] {
  const out = new Map<string, string>();
  const skip = /^(xmlns|rdf|x|xml|stEvt|stRef):/;
  const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  for (const m of xml.matchAll(/\s([A-Za-z][\w-]*:[\w-]+)="([^"]*)"/g)) if (!skip.test(m[1]) && m[2].trim()) out.set(m[1], unesc(m[2].trim()));
  // Lookahead: containers (rdf:Description) don't swallow the properties nested in them.
  for (const m of xml.matchAll(/<([A-Za-z][\w-]*:[\w-]+)(?:\s[^>]*)?>(?=([\s\S]*?)<\/\1>)/g)) {
    if (skip.test(m[1])) continue;
    const items = [...m[2].matchAll(/<rdf:li(?:\s[^>]*)?>([^<]*)<\/rdf:li>/g)].map((x) => unesc(x[1].trim())).filter(Boolean);
    const text = items.length ? items.join('; ') : /</.test(m[2]) ? '' : unesc(m[2].trim());
    if (text) out.set(m[1], text);
  }
  return [...out].map(([name, value]) => ({ name, value }));
}

const IPTC: Record<number, string> = {
  5: 'Title', 10: 'Urgency', 15: 'Category', 20: 'Supplemental categories', 25: 'Keywords', 40: 'Special instructions',
  55: 'Date created', 60: 'Time created', 80: 'Creator', 85: 'Creator title', 90: 'City', 92: 'Sublocation', 95: 'State/province',
  100: 'Country code', 101: 'Country', 103: 'Job ID', 105: 'Headline', 110: 'Credit', 115: 'Source', 116: 'Copyright notice',
  118: 'Contact', 120: 'Caption', 122: 'Caption writer',
};

/** IPTC-IIM records inside a Photoshop APP13 block (8BIM resource 0x0404). Repeated fields are joined. */
export function parseIptc(app13: Uint8Array): { name: string; value: string }[] {
  const out = new Map<string, string[]>();
  let i = 14; // "Photoshop 3.0\0"
  while (i + 12 <= app13.length && ascii(app13, i, 4) === '8BIM') {
    const id = u16be(app13, i + 4);
    const nameLen = app13[i + 6];
    let p = i + 6 + 1 + nameLen;
    if ((1 + nameLen) % 2) p++;
    const size = u32be(app13, p);
    const data = app13.subarray(p + 4, p + 4 + size);
    if (id === 0x0404) {
      let k = 0;
      while (k + 5 <= data.length && data[k] === 0x1c) {
        const rec = data[k + 1], ds = data[k + 2], len = u16be(data, k + 3);
        if (len & 0x8000) break; // extended length: not used for text fields
        const val = dec.decode(data.subarray(k + 5, k + 5 + len)).trim();
        if (rec === 2 && IPTC[ds] && val) out.set(IPTC[ds], [...(out.get(IPTC[ds]) ?? []), val]);
        k += 5 + len;
      }
    }
    i = p + 4 + size + (size % 2);
  }
  return [...out].map(([name, v]) => ({ name, value: v.join('; ') }));
}

/* ---------- top level ---------- */

const isExif = (d: Uint8Array) => ascii(d, 0, 6) === 'Exif\0\0';
const isXmp = (d: Uint8Array) => ascii(d, 0, 40).includes('ns.adobe.com/xap/1.0/');
const ICC = 'ICC_PROFILE\0';

export function parseMetadata(b: Uint8Array): Metadata {
  const md: Metadata = { format: detectFormat(b), tags: [], gps: null, orientation: 1, xmp: null, xmpProps: [], iptc: [], text: [], segments: [] };
  let tiff: Uint8Array | null = null;
  const seg = (kind: Segment['kind'], label: string, offset: number, length: number) => md.segments.push({ kind, label, offset, length });

  if (md.format === 'jpeg') {
    const { segs } = jpegSegments(b);
    for (const s of segs) {
      const d = s.data;
      if (s.marker === 0xe1 && isExif(d)) { tiff ??= d.subarray(6); seg('exif', 'EXIF (APP1)', s.offset, s.length); }
      else if (s.marker === 0xe1 && isXmp(d)) { const z = d.indexOf(0); md.xmp ??= dec.decode(d.subarray(z + 1)); seg('xmp', 'XMP (APP1)', s.offset, s.length); }
      else if (s.marker === 0xe1) seg('xmp', 'Extended XMP (APP1)', s.offset, s.length);
      else if (s.marker === 0xed) { md.iptc.push(...parseIptc(d)); seg('iptc', 'IPTC / Photoshop (APP13)', s.offset, s.length); }
      else if (s.marker === 0xe2 && ascii(d, 0, 12) === ICC) seg('icc', 'Colour profile (APP2)', s.offset, s.length);
      else if (s.marker === 0xfe) { md.text.push({ name: 'Comment', value: clean(dec.decode(d)) }); seg('comment', 'Comment (COM)', s.offset, s.length); }
      else if (s.marker >= 0xe2 && s.marker <= 0xef && s.marker !== 0xee) seg('other', `APP${s.marker - 0xe0} (${clean(ascii(d, 0, 12)).replace(/[^\x20-\x7e]/g, '') || 'unnamed'})`, s.offset, s.length);
    }
  } else if (md.format === 'png') {
    for (const c of pngChunks(b)) {
      const d = c.data;
      if (c.type === 'eXIf') { tiff ??= isExif(d) ? d.subarray(6) : d; seg('exif', 'EXIF (eXIf chunk)', c.offset, c.length); }
      else if (c.type === 'tEXt') {
        const z = d.indexOf(0), key = latin1(d.subarray(0, z));
        md.text.push({ name: key, value: latin1(d.subarray(z + 1)) });
        seg('text', `Text "${key}" (tEXt)`, c.offset, c.length);
      } else if (c.type === 'iTXt') {
        const z = d.indexOf(0), key = latin1(d.subarray(0, z)), compressed = d[z + 1] === 1;
        let p = z + 3; p = d.indexOf(0, p) + 1; p = d.indexOf(0, p) + 1; // language, translated keyword
        const value = compressed ? `(compressed, ${d.length - p} bytes)` : dec.decode(d.subarray(p));
        if (key === 'XML:com.adobe.xmp' && !compressed) { md.xmp ??= value; seg('xmp', 'XMP (iTXt)', c.offset, c.length); }
        else { md.text.push({ name: key, value }); seg('text', `Text "${key}" (iTXt)`, c.offset, c.length); }
      } else if (c.type === 'zTXt') {
        const z = d.indexOf(0), key = latin1(d.subarray(0, z));
        // ponytail: compressed text is listed, not inflated (would pull a zlib decoder into this page).
        md.text.push({ name: key, value: `(compressed, ${d.length - z - 2} bytes)` });
        seg('text', `Text "${key}" (zTXt)`, c.offset, c.length);
      } else if (c.type === 'tIME' && d.length >= 7) {
        const p = (n: number) => String(n).padStart(2, '0');
        md.text.push({ name: 'Last modified (UTC)', value: `${u16be(d, 0)}-${p(d[2])}-${p(d[3])} ${p(d[4])}:${p(d[5])}:${p(d[6])}` });
        seg('time', 'Modification time (tIME)', c.offset, c.length);
      } else if (c.type === 'pHYs' && d.length >= 9) {
        const x = u32be(d, 0), y = u32be(d, 4);
        md.text.push({ name: 'Pixel density', value: d[8] === 1 ? `${Math.round(x * 0.0254)} × ${Math.round(y * 0.0254)} dpi` : `${x}:${y} aspect` });
      } else if (c.type === 'iCCP') {
        md.text.push({ name: 'Colour profile', value: latin1(d.subarray(0, d.indexOf(0))) });
        seg('icc', 'Colour profile (iCCP)', c.offset, c.length);
      }
    }
  } else if (md.format === 'webp') {
    for (const c of riffChunks(b)) {
      if (c.type === 'EXIF') { tiff ??= isExif(c.data) ? c.data.subarray(6) : c.data; seg('exif', 'EXIF chunk', c.offset, c.length); }
      else if (c.type === 'XMP ') { md.xmp ??= dec.decode(c.data); seg('xmp', 'XMP chunk', c.offset, c.length); }
      else if (c.type === 'ICCP') seg('icc', 'Colour profile (ICCP chunk)', c.offset, c.length);
    }
  }

  if (tiff) {
    const { tags, raw } = parseTiff(tiff);
    md.tags = tags;
    const o = raw.get('Image:Orientation');
    if (Array.isArray(o) && o[0] >= 1 && o[0] <= 8) md.orientation = o[0];
    const lat = raw.get('GPS:Latitude'), lon = raw.get('GPS:Longitude');
    if (Array.isArray(lat) && Array.isArray(lon)) {
      const la = dmsToDecimal(lat, String(raw.get('GPS:Latitude ref') ?? 'N'));
      const lo = dmsToDecimal(lon, String(raw.get('GPS:Longitude ref') ?? 'E'));
      const alt = raw.get('GPS:Altitude'), altRef = raw.get('GPS:Altitude ref');
      if (la !== null && lo !== null && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && !(la === 0 && lo === 0)) {
        md.gps = { lat: la, lon: lo, alt: Array.isArray(alt) ? (Array.isArray(altRef) && altRef[0] === 1 ? -alt[0] : alt[0]) : null };
      }
    }
  }
  if (md.xmp) md.xmpProps = xmpProps(md.xmp);
  return md;
}

/** The handful of fields people look for first. */
export function summary(md: Metadata): { name: string; value: string }[] {
  const get = (g: string, n: string) => md.tags.find((t) => t.group === g && t.name === n)?.value;
  const x = (n: string) => md.xmpProps.find((p) => p.name === n)?.value;
  const make = get('Image', 'Camera make'), model = get('Image', 'Camera model');
  const camera = make && model && model.toLowerCase().startsWith(make.toLowerCase()) ? model : [make, model].filter(Boolean).join(' ');
  const exposure = [get('Exif', 'Exposure time'), get('Exif', 'F-number'), get('Exif', 'ISO') && `ISO ${get('Exif', 'ISO')}`, get('Exif', 'Focal length')].filter(Boolean).join(' · ');
  const rows: [string, string | undefined][] = [
    ['Camera', camera || undefined],
    ['Lens', get('Exif', 'Lens model') ?? x('aux:Lens') ?? x('exifEX:LensModel')],
    ['Date taken', get('Exif', 'Date taken') ?? x('photoshop:DateCreated') ?? x('xmp:CreateDate')],
    ['Exposure', exposure || undefined],
    ['Software', get('Image', 'Software') ?? x('xmp:CreatorTool')],
    ['Author', get('Image', 'Artist') ?? md.iptc.find((i) => i.name === 'Creator')?.value ?? x('dc:creator')],
    ['Copyright', get('Image', 'Copyright') ?? md.iptc.find((i) => i.name === 'Copyright notice')?.value ?? x('dc:rights')],
    ['Orientation', md.orientation !== 1 ? ENUMS.Orientation[md.orientation] : undefined],
    ['Serial number', get('Exif', 'Camera serial number')],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]).map(([name, value]) => ({ name, value }));
}
