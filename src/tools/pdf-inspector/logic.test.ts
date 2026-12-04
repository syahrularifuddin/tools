import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, PDFName } from '@cantoo/pdf-lib';
import { fromLocalInput, parsePdfDate, pdfVersion, readInfo, toLocalInput } from './logic';
import { stripMetadata, writeInfo } from './pdf';
import { loadPdf, savePdf } from '../pdf-organizer/pages';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));

describe('PDF dates', () => {
  it('reads UTC, offsets and partial dates', () => {
    expect(parsePdfDate('D:20261204065508Z')?.toISOString()).toBe('2026-12-04T06:55:08.000Z');
    expect(parsePdfDate("D:20261204135508+07'00'")?.toISOString()).toBe('2026-12-04T06:55:08.000Z');
    expect(parsePdfDate("D:20261204015508-05'00")?.toISOString()).toBe('2026-12-04T06:55:08.000Z');
    expect(parsePdfDate('D:2024')?.getFullYear()).toBe(2024);
    expect(parsePdfDate('20240229')?.getDate()).toBe(29);
  });

  it('rejects junk', () => {
    expect(parsePdfDate('')).toBeNull();
    expect(parsePdfDate(null)).toBeNull();
    expect(parsePdfDate('yesterday')).toBeNull();
    expect(parsePdfDate('D:20241301')).toBeNull();
  });

  it('round-trips the datetime-local value in local time', () => {
    const d = new Date(2026, 1, 3, 4, 5);
    expect(toLocalInput(d)).toBe('2026-02-03T04:05');
    expect(fromLocalInput('2026-02-03T04:05')?.getTime()).toBe(d.getTime());
    expect(fromLocalInput('2026-02-31T04:05')).toBeNull();
    expect(fromLocalInput('')).toBeNull();
    expect(toLocalInput(null)).toBe('');
    expect(toLocalInput(new Date(NaN))).toBe('');
  });

  it('reads pdf.js info', () => {
    const r = readInfo({ Title: ' Sample A ', Author: 3, PDFFormatVersion: '1.7' });
    expect(r.Title).toBe('Sample A');
    expect(r.Author).toBe('');
    expect(r.ModDate).toBe('');
    expect(readInfo(null).Title).toBe('');
    expect(pdfVersion({ PDFFormatVersion: '1.7' })).toBe('1.7');
    expect(pdfVersion(undefined)).toBe('');
  });
});

describe('writing metadata', () => {
  it('edits, clears and keeps the rest', async () => {
    const d = await loadPdf(fixture('sample.pdf'));
    d.catalog.set(PDFName.of('Metadata'), d.context.register(d.context.stream('<x:xmpmeta/>')));
    const values = { Title: 'Ünïcode title', Author: '', Subject: 'S', Keywords: 'a, b', Creator: 'me', Producer: 'p' };
    const created = new Date(Date.UTC(2020, 0, 2, 3, 4, 5));
    expect((await writeInfo(d, values, created, null)).xmpRemoved).toBe(true);
    const r = await PDFDocument.load(await savePdf(d), { updateMetadata: false });
    expect(r.getTitle()).toBe('Ünïcode title');
    expect(r.getAuthor()).toBeUndefined();
    expect(r.getKeywords()).toBe('a, b');
    expect(r.getCreationDate()?.toISOString()).toBe('2020-01-02T03:04:05.000Z');
    expect(r.getModificationDate()).toBeUndefined();
    expect(r.catalog.has(PDFName.of('Metadata'))).toBe(false);
  });

  it('strips Info, XMP and page metadata for good', async () => {
    const d = await loadPdf(fixture('sample.pdf'));
    const xmp = d.context.register(d.context.stream('<x:xmpmeta>secret-author</x:xmpmeta>'));
    d.catalog.set(PDFName.of('Metadata'), xmp);
    d.getPage(0).node.set(PDFName.of('Metadata'), d.context.register(d.context.stream('<x:xmpmeta>page</x:xmpmeta>')));
    const oldId = d.context.trailerInfo.ID?.toString();
    const s = await stripMetadata(d);
    expect(d.context.trailerInfo.ID?.toString()).toMatch(/^\[ <[0-9A-F]{32}> <[0-9A-F]{32}> \]$/i);
    expect(d.context.trailerInfo.ID?.toString()).not.toBe(oldId);
    expect(s.info).toEqual(expect.arrayContaining(['Title', 'Author', 'Producer']));
    expect(s.xmp).toBe(true);
    expect(s.pageXmp).toBe(1);
    const bytes = await savePdf(d);
    const text = new TextDecoder('latin1').decode(bytes);
    expect(text).not.toContain('/Info');
    const r = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(r.getTitle()).toBeUndefined();
    expect(r.getAuthor()).toBeUndefined();
    expect(r.getPageCount()).toBe(3);
  });
});
