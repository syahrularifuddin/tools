import { describe, it, expect } from 'vitest';
import { stripMetadata, crc32, orientationTiff } from './logic';
import { parseMetadata, parseTiff, jpegSegments, pngChunks } from '../image-metadata/logic';
import { fixture, buildTiff, exifApp1, jpegSeg, pngChunk, pngWith, riffChunk, webpWith, str, utf8, cat, has } from '../image-metadata/testkit';

const keep = { keepIcc: true, keepOrientation: true };
const tail = (b: Uint8Array) => b.subarray(jpegSegments(b).sos);

describe('JPEG', () => {
  const src = fixture('sample.jpg');
  const r = stripMetadata(src, keep)!;
  it('drops EXIF and GPS, keeps the colour profile', () => {
    expect(r.removed).toEqual(['EXIF: camera, settings, dates and GPS location']);
    expect(r.kept).toEqual(['Colour profile']);
    expect(has(r.bytes, 'HaloCam')).toBe(false);
    expect(has(r.bytes, 'Exif')).toBe(false);
    expect(has(r.bytes, 'ICC_PROFILE')).toBe(true);
    const md = parseMetadata(r.bytes);
    expect(md.tags).toEqual([]);
    expect(md.gps).toBeNull();
  });
  it('copies the image data byte for byte', () => {
    expect(tail(r.bytes)).toEqual(tail(src));
    expect(r.bytes.length).toBe(src.length - (0xd4 + 2));
    expect([r.bytes[0], r.bytes[1]]).toEqual([0xff, 0xd8]);
    expect([...r.bytes.subarray(-2)]).toEqual([0xff, 0xd9]);
  });
  it('can drop the colour profile too', () => {
    const r2 = stripMetadata(src, { keepIcc: false, keepOrientation: true })!;
    expect(has(r2.bytes, 'ICC_PROFILE')).toBe(false);
    expect(r2.removed).toContain('Colour profile');
  });
  it('keeps only the orientation when the photo is rotated', () => {
    const rotated = cat(new Uint8Array([0xff, 0xd8]), exifApp1(buildTiff([{ tag: 0x010f, type: 2, value: 'Phone' }, { tag: 0x0112, type: 3, value: [6] }],
      [], [{ tag: 1, type: 2, value: 'N' }, { tag: 2, type: 5, value: [1, 1, 2, 1, 3, 1] }])), fixture('large.jpg').subarray(2));
    const out = stripMetadata(rotated, keep)!;
    expect(out.kept).toContain('Orientation');
    const md = parseMetadata(out.bytes);
    expect(md.orientation).toBe(6);
    expect(md.tags.map((t) => t.name)).toEqual(['Orientation']);
    expect(md.gps).toBeNull();
    // JFIF APP0 stays first, the new APP1 follows it
    expect(jpegSegments(out.bytes).segs.slice(0, 2).map((s) => s.marker)).toEqual([0xe0, 0xe1]);
    expect(parseMetadata(stripMetadata(rotated, { keepIcc: true, keepOrientation: false })!.bytes).orientation).toBe(1);
  });
  it('drops XMP, IPTC, comments and trailing data', () => {
    const app13 = cat(str('Photoshop 3.0\0'), str('8BIM'), new Uint8Array([4, 4, 0, 0, 0, 0, 0, 0]));
    const jpg = cat(new Uint8Array([0xff, 0xd8]), jpegSeg(0xe1, cat(str(`http${'://'}ns.adobe.com/xap/1.0/\0`), utf8('<x:xmpmeta/>'))), jpegSeg(0xed, app13), jpegSeg(0xfe, str('note')), src.subarray(2), str('MPF-SECOND-IMAGE'));
    const out = stripMetadata(jpg, keep)!;
    expect(out.removed).toEqual([
      'XMP: editing history, keywords, rights', 'IPTC: caption, creator, keywords', 'Comment',
      'EXIF: camera, settings, dates and GPS location', 'Data after the image (16 bytes, e.g. extra pictures or depth maps)',
    ]);
    expect(out.bytes).toEqual(r.bytes);
  });
  it('rejects a JPEG with no image data', () => {
    expect(() => stripMetadata(src.subarray(0, 300), keep)).toThrow(/damaged/);
  });
});

describe('PNG', () => {
  const png = pngWith(fixture('sample.png'), pngChunk('tEXt', str('Author\0Ana')), pngChunk('eXIf', buildTiff([{ tag: 0x0112, type: 3, value: [8] }, { tag: 0x010f, type: 2, value: 'HaloCam' }])),
    pngChunk('tIME', new Uint8Array(7)), pngChunk('prVt', str('secret')));
  it('drops text, EXIF, time and unknown ancillary chunks; IDAT is untouched', () => {
    const out = stripMetadata(png, keep)!;
    expect(out.removed).toEqual(['Text "Author" (tEXt)', 'EXIF: camera, settings, dates and GPS location', 'Modification time', 'Chunk "prVt"']);
    const types = pngChunks(out.bytes).map((c) => c.type);
    expect(types).toEqual(['IHDR', 'eXIf', 'IDAT', 'IDAT', 'IDAT', 'IEND']);
    expect(has(out.bytes, 'HaloCam')).toBe(false);
    const idat = (b: Uint8Array) => cat(...pngChunks(b).filter((c) => c.type === 'IDAT').map((c) => c.data));
    expect(idat(out.bytes)).toEqual(idat(png));
    expect(parseMetadata(out.bytes).orientation).toBe(8);
  });
  it('the new eXIf chunk has a valid CRC', () => {
    const c = pngChunks(stripMetadata(png, keep)!.bytes)[1];
    const b = stripMetadata(png, keep)!.bytes;
    const crc = new DataView(b.buffer).getUint32(c.offset + c.length - 4);
    expect(crc).toBe(crc32(b.subarray(c.offset + 4, c.offset + c.length - 4)));
  });
  it('a clean PNG comes back identical', () => {
    const p = fixture('sample.png');
    expect(stripMetadata(p, keep)).toEqual({ bytes: p, removed: [], kept: [] });
  });
});

describe('WebP', () => {
  it('drops EXIF and XMP chunks and fixes the header', () => {
    const src = fixture('sample.webp');
    const w = webpWith(src, 0x0c, riffChunk('EXIF', buildTiff([{ tag: 0x010f, type: 2, value: 'HaloCam' }])), riffChunk('XMP ', utf8('<x/>')));
    const out = stripMetadata(w, keep)!;
    expect(out.removed).toEqual(['EXIF: camera, settings, dates and GPS location', 'XMP: editing history, keywords, rights']);
    expect(out.bytes).toEqual(src); // back to the original file exactly
    const noIcc = stripMetadata(w, { keepIcc: false, keepOrientation: true })!.bytes;
    expect(noIcc[20] & 0x2c).toBe(0);
    expect(new DataView(noIcc.buffer).getUint32(4, true)).toBe(noIcc.length - 8);
    expect(has(noIcc, 'ICCP')).toBe(false);
  });
});

describe('other formats and helpers', () => {
  it('returns null where a lossless strip is not possible', () => {
    expect(stripMetadata(fixture('sample.gif'), keep)).toBeNull();
    expect(stripMetadata(fixture('sample.bmp'), keep)).toBeNull();
  });
  it('crc32 known answers', () => {
    expect(crc32(str('123456789'))).toBe(0xcbf43926);
    expect(crc32(str('IEND'))).toBe(0xae426082);
  });
  it('orientationTiff parses back', () => {
    expect(parseTiff(orientationTiff(3)).tags).toEqual([{ group: 'Image', id: 0x0112, name: 'Orientation', value: 'Rotated 180°' }]);
  });
});
