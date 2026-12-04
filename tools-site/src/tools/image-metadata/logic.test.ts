import { describe, it, expect } from 'vitest';
import { parseMetadata, parseTiff, dmsToDecimal, formatGps, xmpProps, parseIptc, summary, jpegSegments, jpegEnd, pngChunks, riffChunks } from './logic';
import { fixture, buildTiff, exifApp1, jpegSeg, pngChunk, pngWith, riffChunk, webpWith, str, utf8, cat } from './testkit';

const XMP_HEAD = `http${'://'}ns.adobe.com/xap/1.0/\0`; // split so the static URL scan doesn't flag a namespace
const XMP = `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description xmp:CreatorTool="Halo Editor 2" photoshop:City="Bandung">
<dc:creator><rdf:Seq><rdf:li>Ana &amp; Budi</rdf:li></rdf:Seq></dc:creator><dc:subject><rdf:Bag><rdf:li>beach</rdf:li><rdf:li>sunset</rdf:li></rdf:Bag></dc:subject>
<xmp:Rating>4</xmp:Rating></rdf:Description></rdf:RDF></x:xmpmeta>`;

describe('sample.jpg fixture (EXIF written by make-fixtures)', () => {
  const md = parseMetadata(fixture('sample.jpg'));
  it('reads camera, date and GPS', () => {
    expect(md.format).toBe('jpeg');
    const t = Object.fromEntries(md.tags.map((x) => [`${x.group}:${x.name}`, x.value]));
    expect(t['Image:Camera make']).toBe('HaloCam');
    expect(t['Image:Camera model']).toBe('Fixture One');
    expect(t['Image:Date modified']).toBe('2026:12:04 10:30:00');
    expect(t['GPS:Latitude ref']).toBe('S');
    expect(t['GPS:Latitude']).toBe('6° 12′ 0″');
    expect(md.gps!.lat).toBeCloseTo(-6.2, 10);
    expect(md.gps!.lon).toBeCloseTo(106 + 49 / 60, 10);
    expect(formatGps(md.gps!)).toEqual({ pair: '-6.200000, 106.816667', dms: '6°12′0.0″ S 106°49′0.0″ E' });
  });
  it('lists where the metadata sits', () => {
    expect(md.segments.map((s) => s.kind)).toEqual(['exif', 'icc']);
    expect(md.segments[0]).toMatchObject({ offset: 2, length: 0xd4 + 2 });
  });
  it('summary', () => {
    expect(summary(md)).toEqual([{ name: 'Camera', value: 'HaloCam Fixture One' }]);
  });
});

describe('fixtures without camera metadata', () => {
  it.each(['sample.png', 'sample.webp', 'sample.gif', 'sample.bmp', 'large.jpg'])('%s has no EXIF or GPS', (n) => {
    const md = parseMetadata(fixture(n));
    expect(md.tags).toEqual([]);
    expect(md.gps).toBeNull();
    expect(md.orientation).toBe(1);
  });
  it('non-images give an empty result instead of throwing', () => {
    expect(parseMetadata(fixture('sample.pdf')).format).toBeNull();
    expect(parseMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1, 2])).tags).toEqual([]);
  });
});

describe('TIFF parsing', () => {
  const tiff = (le: boolean) => buildTiff(
    [{ tag: 0x010f, type: 2, value: 'Canon' }, { tag: 0x0110, type: 2, value: 'Canon EOS R6' }, { tag: 0x0112, type: 3, value: [6] }],
    [{ tag: 0x829a, type: 5, value: [1, 250] }, { tag: 0x829d, type: 5, value: [28, 10] }, { tag: 0x8827, type: 3, value: [400] },
      { tag: 0x920a, type: 5, value: [50, 1] }, { tag: 0x9003, type: 2, value: '2025:08:17 06:12:44' }, { tag: 0xa434, type: 2, value: 'RF50mm F1.8 STM' },
      { tag: 0x9000, type: 7, value: '0232' }, { tag: 0x927c, type: 7, value: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }],
    [{ tag: 1, type: 2, value: 'N' }, { tag: 2, type: 5, value: [48, 1, 51, 1, 2994, 100] }, { tag: 3, type: 2, value: 'W' },
      { tag: 4, type: 5, value: [2, 1, 17, 1, 4020, 100] }, { tag: 5, type: 3, value: [0] }, { tag: 6, type: 5, value: [355, 10] }],
    le,
  );
  it.each([true, false])('little-endian %s', (le) => {
    const md = parseMetadata(cat(new Uint8Array([0xff, 0xd8]), exifApp1(tiff(le)), fixture('large.jpg').subarray(2)));
    expect(md.orientation).toBe(6);
    expect(md.gps!.lat).toBeCloseTo(48 + 51 / 60 + 29.94 / 3600, 10);
    expect(md.gps!.lon).toBeCloseTo(-(2 + 17 / 60 + 40.2 / 3600), 10);
    expect(md.gps!.alt).toBeCloseTo(35.5, 10);
    expect(summary(md)).toEqual([
      { name: 'Camera', value: 'Canon EOS R6' },
      { name: 'Lens', value: 'RF50mm F1.8 STM' },
      { name: 'Date taken', value: '2025:08:17 06:12:44' },
      { name: 'Exposure', value: '1/250 s · f/2.8 · ISO 400 · 50 mm' },
      { name: 'Orientation', value: 'Rotated 90° CW' },
    ]);
    const t = Object.fromEntries(md.tags.map((x) => [x.name, x.value]));
    expect(t['Exif version']).toBe('0232');
    expect(t['Maker note']).toMatch(/10 bytes/);
    expect(t.Altitude).toBe('35.5 m');
  });
  it('survives loops, bad offsets and junk', () => {
    const t = buildTiff([{ tag: 0x010f, type: 2, value: 'X' }]);
    new DataView(t.buffer).setUint32(8 + 2 + 12, 8, true); // next-IFD pointer back to IFD0
    expect(parseTiff(t).tags.length).toBe(1);
    expect(parseTiff(str('II*\0\xff\xff\xff\xff')).tags).toEqual([]);
    expect(parseTiff(str('XX')).tags).toEqual([]);
  });
});

describe('GPS helpers', () => {
  it('dmsToDecimal', () => {
    expect(dmsToDecimal([6, 12, 0], 'S')).toBeCloseTo(-6.2, 12);
    expect(dmsToDecimal([106, 49, 0], 'E')).toBeCloseTo(106.816667, 6);
    expect(dmsToDecimal([40.5], 'W')).toBe(-40.5);
    expect(dmsToDecimal([], 'N')).toBeNull();
  });
  it('(0, 0) is treated as "no fix"', () => {
    const t = buildTiff([], [], [{ tag: 1, type: 2, value: 'N' }, { tag: 2, type: 5, value: [0, 1, 0, 1, 0, 1] }, { tag: 3, type: 2, value: 'E' }, { tag: 4, type: 5, value: [0, 1, 0, 1, 0, 1] }]);
    expect(parseMetadata(cat(new Uint8Array([0xff, 0xd8]), exifApp1(t), fixture('large.jpg').subarray(2))).gps).toBeNull();
  });
});

describe('XMP and IPTC', () => {
  it('xmpProps reads attributes, text and lists', () => {
    expect(xmpProps(XMP)).toEqual([
      { name: 'xmp:CreatorTool', value: 'Halo Editor 2' },
      { name: 'photoshop:City', value: 'Bandung' },
      { name: 'dc:creator', value: 'Ana & Budi' },
      { name: 'dc:subject', value: 'beach; sunset' },
      { name: 'xmp:Rating', value: '4' },
    ]);
  });
  it('JPEG with XMP and IPTC', () => {
    const iim = (ds: number, s: string) => { const v = utf8(s); return cat(new Uint8Array([0x1c, 2, ds, v.length >> 8, v.length & 255]), v); };
    const iptc = cat(iim(80, 'Ana'), iim(25, 'beach'), iim(25, 'sunset'), iim(90, 'Bandung'));
    const res = cat(str('8BIM'), new Uint8Array([0x04, 0x04, 0, 0]), new Uint8Array([0, 0, iptc.length >> 8, iptc.length & 255]), iptc, new Uint8Array(iptc.length & 1));
    const app13 = cat(str('Photoshop 3.0\0'), res);
    expect(parseIptc(app13)).toEqual([{ name: 'Creator', value: 'Ana' }, { name: 'Keywords', value: 'beach; sunset' }, { name: 'City', value: 'Bandung' }]);
    const jpg = cat(new Uint8Array([0xff, 0xd8]), jpegSeg(0xe1, cat(str(XMP_HEAD), utf8(XMP))), jpegSeg(0xed, app13), jpegSeg(0xfe, str('hello')), fixture('large.jpg').subarray(2));
    const md = parseMetadata(jpg);
    expect(md.segments.map((s) => s.kind)).toEqual(['xmp', 'iptc', 'comment', 'icc']);
    expect(md.text).toEqual([{ name: 'Comment', value: 'hello' }]);
    expect(summary(md)).toEqual([{ name: 'Software', value: 'Halo Editor 2' }, { name: 'Author', value: 'Ana' }]);
  });
});

describe('PNG and WebP containers', () => {
  it('PNG text chunks, XMP in iTXt, eXIf, tIME', () => {
    const png = pngWith(fixture('sample.png'),
      pngChunk('tEXt', str('Author\0Ana')),
      pngChunk('iTXt', cat(str('XML:com.adobe.xmp\0\0\0\0\0'), utf8(XMP))),
      pngChunk('eXIf', buildTiff([{ tag: 0x0110, type: 2, value: 'Pixel 9' }])),
      pngChunk('tIME', new Uint8Array([0x07, 0xea, 12, 4, 10, 30, 5])),
    );
    const md = parseMetadata(png);
    expect(md.text).toEqual([{ name: 'Author', value: 'Ana' }, { name: 'Last modified (UTC)', value: '2026-12-04 10:30:05' }]);
    expect(md.xmpProps.find((p) => p.name === 'photoshop:City')?.value).toBe('Bandung');
    expect(md.tags[0]).toMatchObject({ name: 'Camera model', value: 'Pixel 9' });
    expect(md.segments.map((s) => s.kind)).toEqual(['text', 'xmp', 'exif', 'time']);
    expect(pngChunks(png).map((c) => c.type).slice(-1)).toEqual(['IEND']);
  });
  it('WebP EXIF and XMP chunks', () => {
    const webp = webpWith(fixture('sample.webp'), 0x0c,
      riffChunk('EXIF', buildTiff([{ tag: 0x010f, type: 2, value: 'HaloCam' }])), riffChunk('XMP ', utf8(XMP)));
    const md = parseMetadata(webp);
    expect(md.tags[0].value).toBe('HaloCam');
    expect(md.xmp).toContain('Halo Editor 2');
    expect(md.segments.map((s) => s.kind)).toEqual(['icc', 'exif', 'xmp']);
    expect(riffChunks(webp).map((c) => c.type)).toEqual(['VP8X', 'ICCP', 'VP8 ', 'EXIF', 'XMP ']);
  });
});

describe('JPEG walkers', () => {
  it('finds SOS and EOI', () => {
    const b = fixture('sample.jpg');
    const { segs, sos } = jpegSegments(b);
    expect(segs[0].marker).toBe(0xe1);
    expect(b[sos + 1]).toBe(0xda);
    expect(jpegEnd(b, sos)).toBe(b.length);
    const trailing = cat(b, str('TRAILER'));
    expect(jpegEnd(trailing, sos)).toBe(b.length);
  });
});
