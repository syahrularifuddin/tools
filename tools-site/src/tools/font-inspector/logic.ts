// Small sfnt reader: enough of TrueType/OpenType (and WOFF 1, whose tables are zlib-compressed)
// to show names, vertical metrics, glyph count and the characters a font maps.

export type FontFormat = 'ttf' | 'otf' | 'ttc' | 'woff' | 'woff2';

export interface FontInfo {
  format: FontFormat;
  names: Partial<Record<NameKey, string>>;
  unitsPerEm?: number;
  ascender?: number; descender?: number; lineGap?: number;
  typoAscender?: number; typoDescender?: number; typoLineGap?: number;
  winAscent?: number; winDescent?: number;
  xHeight?: number; capHeight?: number;
  weightClass?: number; widthClass?: number;
  italic?: boolean;
  numGlyphs?: number;
  /** Code points with a glyph, ascending. */
  codePoints: number[];
  tables: string[];
}

export const NAME_IDS = {
  copyright: 0, family: 1, subfamily: 2, fullName: 4, version: 5, postscript: 6,
  manufacturer: 8, designer: 9, license: 13, typoFamily: 16, typoSubfamily: 17,
} as const;
export type NameKey = keyof typeof NAME_IDS;

export class FontError extends Error {}

const tag = (v: DataView, o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));

/** Detect the container from the first four bytes. */
export function detectFormat(bytes: Uint8Array): FontFormat | null {
  if (bytes.length < 12) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const t = tag(v, 0);
  if (t === 'wOFF') return 'woff';
  if (t === 'wOF2') return 'woff2';
  if (t === 'OTTO') return 'otf';
  if (t === 'ttcf') return 'ttc';
  if (v.getUint32(0) === 0x00010000 || t === 'true') return 'ttf';
  return null;
}

type Tables = Map<string, DataView>;
type Inflate = (data: Uint8Array) => Promise<Uint8Array>;

/** zlib (RFC 1950) inflate with the browser's DecompressionStream. */
export async function inflateZlib(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function sfntTables(v: DataView, start: number): Tables {
  const n = v.getUint16(start + 4);
  const out: Tables = new Map();
  for (let i = 0; i < n; i++) {
    const r = start + 12 + i * 16;
    const off = v.getUint32(r + 8), len = v.getUint32(r + 12);
    if (off + len > v.byteLength) throw new FontError('The table directory points past the end of the file.');
    out.set(tag(v, r), new DataView(v.buffer, v.byteOffset + off, len));
  }
  return out;
}

async function woffTables(v: DataView, inflate: Inflate): Promise<Tables> {
  const n = v.getUint16(12);
  const out: Tables = new Map();
  for (let i = 0; i < n; i++) {
    const r = 44 + i * 20;
    const off = v.getUint32(r + 4), comp = v.getUint32(r + 8), orig = v.getUint32(r + 12);
    if (off + comp > v.byteLength) throw new FontError('The table directory points past the end of the file.');
    const raw = new Uint8Array(v.buffer, v.byteOffset + off, comp);
    const data = comp < orig ? await inflate(raw) : raw;
    out.set(tag(v, r), new DataView(data.buffer, data.byteOffset, data.byteLength));
  }
  return out;
}

function readName(t: DataView): FontInfo['names'] {
  const count = t.getUint16(2), strOff = t.getUint16(4);
  // Best record per name id: Windows Unicode English (US) > other Windows Unicode > Unicode > Mac Roman.
  const best = new Map<number, { score: number; text: string }>();
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    if (r + 12 > t.byteLength) break;
    const platform = t.getUint16(r), enc = t.getUint16(r + 2), lang = t.getUint16(r + 4), id = t.getUint16(r + 6);
    const len = t.getUint16(r + 8), off = strOff + t.getUint16(r + 10);
    if (off + len > t.byteLength) continue;
    let score = 0, text = '';
    if (platform === 3 && (enc === 1 || enc === 10) || platform === 0) {
      score = platform === 3 ? (lang === 0x409 ? 4 : 3) : 2;
      for (let j = 0; j + 1 < len; j += 2) text += String.fromCharCode(t.getUint16(off + j));
    } else if (platform === 1 && enc === 0) {
      score = lang === 0 ? 1 : 0.5;
      for (let j = 0; j < len; j++) text += String.fromCharCode(t.getUint8(off + j));
    } else continue;
    if (!best.has(id) || best.get(id)!.score < score) best.set(id, { score, text: text.replace(/\0/g, '').trim() });
  }
  const names: FontInfo['names'] = {};
  for (const [k, id] of Object.entries(NAME_IDS) as [NameKey, number][]) {
    const b = best.get(id);
    if (b?.text) names[k] = b.text;
  }
  return names;
}

const MAX_CODEPOINTS = 0x110000;
/** Stop walking cmap ranges after this many steps, so a hostile table can't hang the tab. */
const MAX_STEPS = 2_000_000;

function readCmap(t: DataView): number[] {
  const n = t.getUint16(2);
  let pick = -1, pickScore = 0;
  for (let i = 0; i < n; i++) {
    const r = 4 + i * 8;
    const platform = t.getUint16(r), enc = t.getUint16(r + 2), off = t.getUint32(r + 4);
    if (off + 4 > t.byteLength) continue;
    const format = t.getUint16(off);
    let score = 0;
    if (format === 12 && (platform === 3 && enc === 10 || platform === 0)) score = 3;
    else if (format === 4 && (platform === 3 && (enc === 1 || enc === 0) || platform === 0)) score = 2;
    if (score > pickScore) { pickScore = score; pick = off; }
  }
  if (pick < 0) return [];
  const set = new Set<number>();
  let steps = 0;
  const format = t.getUint16(pick);
  if (format === 12) {
    const groups = t.getUint32(pick + 12);
    for (let g = 0; g < groups; g++) {
      const r = pick + 16 + g * 12;
      if (r + 12 > t.byteLength) break;
      const start = t.getUint32(r), end = Math.min(t.getUint32(r + 4), MAX_CODEPOINTS - 1), gid = t.getUint32(r + 8);
      for (let c = start; c <= end && steps++ < MAX_STEPS; c++) if (gid + (c - start) !== 0) set.add(c);
    }
  } else {
    const segX2 = t.getUint16(pick + 6);
    const ends = pick + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
    for (let i = 0; i < segX2 / 2; i++) {
      const end = t.getUint16(ends + i * 2), start = t.getUint16(starts + i * 2);
      const delta = t.getInt16(deltas + i * 2), rAddr = ranges + i * 2, rOff = t.getUint16(rAddr);
      for (let c = start; c <= end && c !== 0xffff && steps++ < MAX_STEPS; c++) {
        let gid: number;
        if (rOff === 0) gid = (c + delta) & 0xffff;
        else {
          const a = rAddr + rOff + 2 * (c - start);
          if (a + 2 > t.byteLength) break;
          const g = t.getUint16(a);
          gid = g === 0 ? 0 : (g + delta) & 0xffff;
        }
        if (gid !== 0) set.add(c);
      }
    }
  }
  return [...set].sort((a, b) => a - b);
}

/** Parse a font file. WOFF2 (Brotli + transformed tables) isn't read: only the format is returned. */
export async function parseFont(bytes: Uint8Array, inflate: Inflate = inflateZlib): Promise<FontInfo> {
  const format = detectFormat(bytes);
  if (!format) throw new FontError('This is not a TrueType, OpenType, WOFF or WOFF2 font.');
  const info: FontInfo = { format, names: {}, codePoints: [], tables: [] };
  if (format === 'woff2') return info;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let tables: Tables;
  try {
    if (format === 'woff') tables = await woffTables(v, inflate);
    else if (format === 'ttc') tables = sfntTables(v, v.getUint32(12)); // first font of the collection
    else tables = sfntTables(v, 0);
  } catch (e) {
    if (e instanceof FontError) throw e;
    throw new FontError('The font file is damaged or cut short.');
  }
  info.tables = [...tables.keys()].sort();
  const safe = (f: () => void) => { try { f(); } catch { /* a short table just leaves its fields empty */ } };
  const head = tables.get('head'), hhea = tables.get('hhea'), os2 = tables.get('OS/2'), maxp = tables.get('maxp');
  const name = tables.get('name'), cmap = tables.get('cmap');
  if (head) safe(() => { info.unitsPerEm = head.getUint16(18); info.italic = (head.getUint16(44) & 2) !== 0; });
  if (hhea) safe(() => { info.ascender = hhea.getInt16(4); info.descender = hhea.getInt16(6); info.lineGap = hhea.getInt16(8); });
  if (maxp) safe(() => { info.numGlyphs = maxp.getUint16(4); });
  if (os2) safe(() => {
    info.weightClass = os2.getUint16(4); info.widthClass = os2.getUint16(6);
    if (os2.byteLength >= 78) {
      info.typoAscender = os2.getInt16(68); info.typoDescender = os2.getInt16(70); info.typoLineGap = os2.getInt16(72);
      info.winAscent = os2.getUint16(74); info.winDescent = os2.getUint16(76);
    }
    if (os2.getUint16(0) >= 2 && os2.byteLength >= 90) { info.xHeight = os2.getInt16(86); info.capHeight = os2.getInt16(88); }
  });
  if (name) safe(() => { info.names = readName(name); });
  if (cmap) safe(() => { info.codePoints = readCmap(cmap); });
  return info;
}

/** Characters worth drawing in a glyph grid: no controls, surrogates or whitespace-only code points. */
export const drawable = (cp: number) => !(cp < 0x21 || (cp >= 0x7f && cp <= 0xa0) || (cp >= 0xd800 && cp <= 0xdfff) || cp === 0xad);

export const hexCp = (cp: number) => 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');

const WEIGHTS: Record<number, string> = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
export const weightName = (w: number) => WEIGHTS[Math.round(w / 100) * 100] ?? '';

/** A value in font units as em, e.g. 1638 of 2048 → "0.8 em". */
export function em(units: number | undefined, upm: number | undefined): string {
  if (units === undefined || !upm) return '—';
  return `${Number((units / upm).toFixed(3))} em`;
}

const MIME: Record<FontFormat, string> = { ttf: 'truetype', otf: 'opentype', ttc: 'collection', woff: 'woff', woff2: 'woff2' };

/** A ready @font-face rule for this file. */
export function fontFaceCss(family: string, file: string, format: FontFormat, weight = 400, italic = false): string {
  const fam = family.replace(/["\\]/g, '');
  return `@font-face {
  font-family: "${fam}";
  src: url("${file.replace(/["\\]/g, '')}") format("${MIME[format]}");
  font-weight: ${weight};
  font-style: ${italic ? 'italic' : 'normal'};
  font-display: swap;
}

body {
  font-family: "${fam}", system-ui, sans-serif;
}`;
}

/** Ratios measured from canvas text metrics (per 1 px of font size). */
export interface Measured { ascent: number; descent: number; xHeight: number; capHeight: number; avgWidth: number }

export function ratios(m: { ascent: number; descent: number; x: number; cap: number; width: number; chars: number }, size: number): Measured | null {
  if (!(size > 0) || !m.chars) return null;
  const r = (v: number) => (Number.isFinite(v) ? v / size : 0);
  return { ascent: r(m.ascent), descent: r(m.descent), xHeight: r(m.x), capHeight: r(m.cap), avgWidth: r(m.width / m.chars) };
}
