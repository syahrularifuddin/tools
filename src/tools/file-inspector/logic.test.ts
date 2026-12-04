import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { detectType, extensionMatches, hexDump, looksLikeText } from './logic';

const hex = (s: string) => new Uint8Array(s.split(/\s+/).filter(Boolean).map((h) => parseInt(h, 16)));
const txt = (s: string) => new TextEncoder().encode(s);
const fixture = (n: string) => new Uint8Array(readFileSync(new URL(`../../../e2e/fixtures/${n}`, import.meta.url))).subarray(0, 4096);
const label = (b: Uint8Array) => detectType(b)?.label;

describe('detectType', () => {
  it('known signatures', () => {
    expect(label(hex('89 50 4E 47 0D 0A 1A 0A 00 00'))).toBe('PNG image');
    expect(label(hex('FF D8 FF E0 00 10 4A 46'))).toBe('JPEG image');
    expect(label(txt('GIF89a\x01\x00'))).toBe('GIF image');
    expect(label(txt('%PDF-1.7\n'))).toBe('PDF document');
    expect(label(hex('1F 8B 08 00'))).toBe('Gzip archive');
    expect(label(hex('37 7A BC AF 27 1C 00 04'))).toBe('7-Zip archive');
    expect(label(hex('7F 45 4C 46 02 01'))).toBe('ELF executable (Linux)');
    expect(label(hex('4D 5A 90 00'))).toBe('Windows executable');
    expect(label(hex('00 61 73 6D 01 00 00 00'))).toBe('WebAssembly module');
    expect(label(txt('SQLite format 3\0'))).toBe('SQLite database');
    expect(label(txt('ID3\x04\x00'))).toBe('MP3 audio');
    expect(label(hex('FF FB 90 64'))).toBe('MP3 audio');
    expect(label(txt('OggS\0\x02'))).toBe('Ogg media');
  });

  it('RIFF and ftyp containers by sub-type', () => {
    expect(label(txt('RIFF\x24\0\0\0WAVEfmt '))).toBe('WAV audio');
    expect(label(txt('RIFF\x24\0\0\0WEBPVP8 '))).toBe('WebP image');
    expect(label(txt('\0\0\0\x18ftypisom\0\0\x02\0'))).toBe('MP4 video');
    expect(label(txt('\0\0\0\x18ftypqt  \0\0\x02\0'))).toBe('QuickTime video');
    expect(label(txt('\0\0\0\x18ftypheic\0\0\0\0'))).toBe('HEIC/HEIF image');
    expect(label(txt('\0\0\0\x1cftypavif\0\0\0\0'))).toBe('AVIF image');
    expect(label(txt('\0\0\0\x1cftypM4A \0\0\0\0'))).toBe('MPEG-4 audio');
  });

  it('TAR at offset 257', () => {
    const b = new Uint8Array(512);
    b.set(txt('ustar'), 257);
    expect(label(b)).toBe('TAR archive');
  });

  it('fixtures', () => {
    expect(label(fixture('sample.png'))).toBe('PNG image');
    expect(label(fixture('sample.jpg'))).toBe('JPEG image');
    expect(label(fixture('sample.gif'))).toBe('GIF image');
    expect(label(fixture('sample.webp'))).toBe('WebP image');
    expect(label(fixture('sample.bmp'))).toBe('BMP image');
    expect(label(fixture('sample.pdf'))).toBe('PDF document');
    expect(label(fixture('sample.zip'))).toBe('ZIP archive');
    expect(label(fixture('sample.docx'))).toBe('Word document (DOCX)');
    expect(label(fixture('sample.wav'))).toBe('WAV audio');
    expect(label(fixture('sample.webm'))).toBe('WebM video');
    expect(label(fixture('sample.svg'))).toBe('SVG image');
    expect(label(fixture('sample.json'))).toBe('JSON data');
    expect(label(fixture('sample.html'))).toBe('HTML document');
    expect(label(fixture('sample.txt'))).toBe('Plain text');
  });

  it('text sniffing and unknown binary', () => {
    expect(label(txt('<?xml version="1.0"?><root/>'))).toBe('XML document');
    expect(label(txt('#!/bin/sh\necho hi'))).toBe('Script (shebang)');
    expect(label(txt('{"a":1}'))).toBe('JSON data');
    expect(label(txt('{"a":'))).toBe('Plain text');
    expect(label(hex('EF BB BF 68 69'))).toBe('Text (UTF-8 with BOM)');
    expect(label(hex('FF FE 68 00'))).toBe('UTF-16 text');
    expect(detectType(hex('00 13 37 00 FF 00'))).toBeNull();
    expect(detectType(new Uint8Array())).toBeNull();
  });
});

describe('helpers', () => {
  it('looksLikeText tolerates a character cut at the end', () => {
    const b = txt('héllo wörld ✓');
    expect(looksLikeText(b.subarray(0, b.length - 1))).toBe(true);
    expect(looksLikeText(hex('00 00 41'))).toBe(false);
  });

  it('extensionMatches', () => {
    const png = detectType(hex('89 50 4E 47 0D 0A 1A 0A'));
    expect(extensionMatches(png, 'PNG')).toBe(true);
    expect(extensionMatches(png, 'jpg')).toBe(false);
    expect(extensionMatches(null, 'jpg')).toBeNull();
  });

  it('hexDump', () => {
    expect(hexDump(txt('The quick brown fox!'))).toBe(
      '00000000  54 68 65 20 71 75 69 63  6b 20 62 72 6f 77 6e 20  |The quick brown |\n' +
      '00000010  66 6f 78 21                                       |fox!|',
    );
    expect(hexDump(hex('00 7f'), 0x100)).toBe('00000100  00 7f                                             |..|');
    expect(hexDump(new Uint8Array())).toBe('');
  });
});
