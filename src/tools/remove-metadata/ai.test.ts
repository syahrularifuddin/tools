import { describe, it, expect } from 'vitest';
import { aiLabels } from './ai';
import { stripMetadata } from './logic';
import { jpegSegments, pngChunks } from '../image-metadata/logic';
import { fixture, buildTiff, exifApp1, jpegSeg, pngChunk, pngWith, riffChunk, webpWith, str, utf8, cat } from '../image-metadata/testkit';

const keep = { keepIcc: true, keepOrientation: true };
const C2PA = 'Content Credentials (C2PA)', SOURCE = 'AI source tag', PROMPT = 'Prompt and settings';
const jumbf = str('\0\0\0\x20jumb\0\0\0\x18jumdc2pa\0\x11\0\x10');
const xmp = utf8('<x Iptc4xmpExt:DigitalSourceType="cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/>');
const utf16 = (s: string) => cat(...[...s].map((c) => new Uint8Array([0, c.charCodeAt(0)])));
const jpeg = (...segs: Uint8Array[]) => cat(new Uint8Array([0xff, 0xd8]), ...segs, fixture('large.jpg').subarray(2));

describe('aiLabels', () => {
  it.each(['sample.jpg', 'large.jpg', 'sample.png', 'sample.webp', 'sample.gif'])('finds nothing in %s', (f) => expect(aiLabels(fixture(f))).toEqual([]));

  it('JPEG: C2PA, source tag and UTF-16 prompt are found, removed, and the scan is untouched', () => {
    const src = jpeg(
      jpegSeg(0xeb, cat(str('JP\0\x01\0\0\0\x01'), jumbf)),
      jpegSeg(0xe1, cat(str(`http${'://'}ns.adobe.com/xap/1.0/\0`), xmp)),
      exifApp1(buildTiff([], [{ tag: 0x9286, type: 7, value: [...cat(str('UNICODE\0'), utf16('a cat\nSteps: 20, Sampler: Euler a'))] }])),
    );
    expect(aiLabels(src)).toEqual([C2PA, SOURCE, PROMPT]);
    const out = stripMetadata(src, keep)!.bytes;
    expect(aiLabels(out)).toEqual([]);
    expect(out.subarray(jpegSegments(out).sos)).toEqual(src.subarray(jpegSegments(src).sos));
  });

  it('PNG: caBX, XMP and ComfyUI graph', () => {
    const src = pngWith(fixture('sample.png'), pngChunk('caBX', jumbf), pngChunk('iTXt', cat(str('XML:com.adobe.xmp\0\0\0\0\0'), xmp)), pngChunk('tEXt', str('prompt\0{"3": {"class_type": "KSampler"}}')));
    expect(aiLabels(src)).toEqual([C2PA, SOURCE, PROMPT]);
    expect(stripMetadata(src, keep)!.bytes).toEqual(fixture('sample.png'));
  });

  it('WebP: C2PA and XMP chunks', () => {
    const src = webpWith(fixture('sample.webp'), 0x04, riffChunk('XMP ', xmp), riffChunk('C2PA', jumbf));
    expect(aiLabels(src)).toEqual([C2PA, SOURCE]);
    expect(stripMetadata(src, keep)!.bytes).toEqual(fixture('sample.webp'));
  });

  it('ignores the same words inside image data', () => {
    expect(aiLabels(pngWith(fixture('sample.png'), pngChunk('IDAT', cat(jumbf, xmp))))).toEqual([]);
    expect(pngChunks(fixture('sample.png')).length).toBeGreaterThan(2);
  });
});
