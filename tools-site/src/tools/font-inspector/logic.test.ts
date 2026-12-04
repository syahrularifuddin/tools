import { describe, it, expect } from 'vitest';
import { zlibSync } from 'fflate';
import { drawable, hexCp, em, weightName, fontFaceCss, ratios, FontError } from './logic';
import { parseFont, detectFormat } from './parse';

// --- a tiny font builder (big-endian writer) ---
class W {
  b: number[] = [];
  u8(v: number) { this.b.push(v & 255); return this; }
  u16(v: number) { return this.u8(v >> 8).u8(v); }
  i16(v: number) { return this.u16(v & 0xffff); }
  u32(v: number) { return this.u16(v >>> 16).u16(v & 0xffff); }
  tag(s: string) { for (const c of s) this.u8(c.charCodeAt(0)); return this; }
  pad(n: number) { for (let i = 0; i < n; i++) this.u8(0); return this; }
  bytes() { return Uint8Array.from(this.b); }
}

function head() { const w = new W().u32(0x10000).u32(0x10000).u32(0).u32(0x5f0f3cf5).u16(0).u16(2048).pad(16); w.i16(0).i16(-400).i16(1000).i16(1800).u16(2); return w.pad(54 - w.b.length).bytes(); }
function hhea() { const w = new W().u32(0x10000).i16(1900).i16(-500).i16(67); return w.pad(36 - w.b.length).bytes(); }
function maxp() { return new W().u32(0x5000).u16(5).bytes(); }
function os2() {
  const w = new W().u16(4).i16(500).u16(700).u16(5); w.pad(68 - w.b.length);
  w.i16(1600).i16(-400).i16(200).u16(1950).u16(520); w.pad(86 - w.b.length); w.i16(1060).i16(1434); return w.pad(96 - w.b.length).bytes();
}
function name() {
  const recs: [number, number, number, number, string][] = [
    [1, 0, 0, 1, 'Mac Fallback'], [3, 1, 0x409, 1, 'Halo Test'], [3, 1, 0x409, 2, 'Bold'], [3, 1, 0x409, 5, 'Version 1.002'], [3, 1, 0x409, 9, 'A. Designer'],
  ];
  const strings = new W(); const w = new W().u16(0).u16(recs.length).u16(6 + recs.length * 12);
  for (const [p, e, l, id, s] of recs) {
    const off = strings.b.length;
    if (p === 3) for (const ch of s) strings.u16(ch.charCodeAt(0)); else for (const ch of s) strings.u8(ch.charCodeAt(0));
    w.u16(p).u16(e).u16(l).u16(id).u16(strings.b.length - off).u16(off);
  }
  return Uint8Array.from([...w.b, ...strings.b]);
}
/** format 4: 'A'..'C' → glyphs 1..3 via delta, 'a' via idRangeOffset → glyph 4, plus the 0xFFFF end segment. */
function cmap() {
  const sub = new W().u16(4).u16(0).u16(0).u16(3 * 2).u16(4).u16(1).u16(2);
  sub.u16(0x43).u16(0x61).u16(0xffff).u16(0); // ends + reservedPad
  sub.u16(0x41).u16(0x61).u16(0xffff); // starts
  sub.i16(1 - 0x41).i16(0).i16(1); // deltas
  sub.u16(0).u16(4).u16(0); // range offsets: segment 1 points 4 bytes ahead → glyphIdArray[0]
  sub.u16(4); // glyphIdArray
  const len = sub.b.length; sub.b[2] = len >> 8; sub.b[3] = len & 255;
  return Uint8Array.from([...new W().u16(0).u16(1).u16(3).u16(1).u32(12).b, ...sub.b]);
}

const TABLES: [string, Uint8Array][] = [['OS/2', os2()], ['cmap', cmap()], ['head', head()], ['hhea', hhea()], ['maxp', maxp()], ['name', name()]];

function ttf(): Uint8Array {
  const w = new W().u32(0x10000).u16(TABLES.length).u16(0).u16(0).u16(0);
  let off = 12 + TABLES.length * 16;
  const body: number[] = [];
  for (const [t, d] of TABLES) { w.tag(t).u32(0).u32(off).u32(d.length); body.push(...d); while (body.length % 4) body.push(0); off = 12 + TABLES.length * 16 + body.length; }
  return Uint8Array.from([...w.b, ...body]);
}

function woff(compress: boolean): Uint8Array {
  const n = TABLES.length;
  const w = new W().tag('wOFF').u32(0x10000).u32(0).u16(n).u16(0).u32(0).u16(1).u16(0).u32(0).u32(0).u32(0).u32(0).u32(0);
  let off = 44 + n * 20;
  const body: number[] = [];
  for (const [t, d] of TABLES) {
    const data = compress ? zlibSync(d) : d;
    w.tag(t).u32(off).u32(data.length).u32(d.length).u32(0);
    body.push(...data); while (body.length % 4) body.push(0);
    off = 44 + n * 20 + body.length;
  }
  return Uint8Array.from([...w.b, ...body]);
}

describe('parseFont', () => {
  it('reads a TrueType file', async () => {
    const f = await parseFont(ttf());
    expect(f.format).toBe('ttf');
    expect(f.names).toEqual({ family: 'Halo Test', subfamily: 'Bold', version: 'Version 1.002', designer: 'A. Designer' });
    expect(f.unitsPerEm).toBe(2048);
    expect([f.ascender, f.descender, f.lineGap]).toEqual([1900, -500, 67]);
    expect([f.typoAscender, f.typoDescender, f.typoLineGap, f.winAscent, f.winDescent]).toEqual([1600, -400, 200, 1950, 520]);
    expect([f.xHeight, f.capHeight, f.weightClass, f.widthClass]).toEqual([1060, 1434, 700, 5]);
    expect(f.italic).toBe(true);
    expect(f.numGlyphs).toBe(5);
    expect(f.codePoints).toEqual([0x41, 0x42, 0x43, 0x61]);
    expect(f.tables).toEqual(['OS/2', 'cmap', 'head', 'hhea', 'maxp', 'name']);
  });
  it('reads WOFF with stored and zlib tables', async () => {
    for (const c of [false, true]) {
      const f = await parseFont(woff(c));
      expect(f.format).toBe('woff');
      expect(f.names.family).toBe('Halo Test');
      expect(f.unitsPerEm).toBe(2048);
      expect(f.codePoints).toEqual([0x41, 0x42, 0x43, 0x61]);
    }
  });
  it('only identifies WOFF2', async () => {
    const f = await parseFont(Uint8Array.from([...new W().tag('wOF2').b, ...new Array(40).fill(0)]));
    expect(f).toEqual({ format: 'woff2', names: {}, codePoints: [], tables: [] });
  });
  it('rejects junk and truncated files', async () => {
    await expect(parseFont(new TextEncoder().encode('hello, this is not a font'))).rejects.toBeInstanceOf(FontError);
    await expect(parseFont(new Uint8Array(0))).rejects.toThrow('not a TrueType');
    await expect(parseFont(ttf().slice(0, 120))).rejects.toBeInstanceOf(FontError);
  });
  it('detects containers', () => {
    expect(detectFormat(new W().tag('OTTO').pad(8).bytes())).toBe('otf');
    expect(detectFormat(new W().tag('ttcf').pad(8).bytes())).toBe('ttc');
    expect(detectFormat(new W().tag('true').pad(8).bytes())).toBe('ttf');
    expect(detectFormat(new W().tag('OTTO').bytes())).toBeNull();
  });
});

describe('helpers', () => {
  it('formats', () => {
    expect(hexCp(0x41)).toBe('U+0041');
    expect(hexCp(0x1f600)).toBe('U+1F600');
    expect(drawable(0x20)).toBe(false);
    expect(drawable(0x41)).toBe(true);
    expect(drawable(0xad)).toBe(false);
    expect(em(1638, 2048)).toBe('0.8 em');
    expect(em(undefined, 2048)).toBe('—');
    expect(em(10, 0)).toBe('—');
    expect(weightName(700)).toBe('Bold');
    expect(weightName(450)).toBe('Medium');
    expect(fontFaceCss('My "Font"', 'my.woff2', 'woff2', 700, true)).toContain('src: url("my.woff2") format("woff2");\n  font-weight: 700;\n  font-style: italic;');
  });
  it('turns measurements into ratios', () => {
    expect(ratios({ ascent: 90, descent: 22, x: 52, cap: 70, width: 500, chars: 10 }, 100)).toEqual({ ascent: 0.9, descent: 0.22, xHeight: 0.52, capHeight: 0.7, avgWidth: 0.5 });
    expect(ratios({ ascent: 1, descent: 1, x: 1, cap: 1, width: 1, chars: 0 }, 100)).toBeNull();
    expect(ratios({ ascent: 1, descent: 1, x: 1, cap: 1, width: 1, chars: 1 }, 0)).toBeNull();
  });
});
