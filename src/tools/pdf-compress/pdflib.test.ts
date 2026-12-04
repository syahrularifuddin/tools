import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { loadForEdit, dropUnreachable, deflateRawStreams } from './pdflib';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));

describe('pdf-lib helpers', () => {
  it('drops orphan objects but keeps the page tree', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([100, 100]);
    doc.context.register(doc.context.obj({ Orphan: true }));
    const before = doc.context.enumerateIndirectObjects().length;
    expect(await dropUnreachable(doc)).toBe(1);
    expect(doc.context.enumerateIndirectObjects().length).toBe(before - 1);
    expect((await PDFDocument.load(await doc.save())).getPageCount()).toBe(1);
  });

  it('deflates unfiltered streams and the result still parses', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([100, 100]);
    const text = new TextEncoder().encode('0 0 m 10 10 l S\n'.repeat(200));
    const ref = doc.context.register(PDFRawStream.of(doc.context.obj({}), text));
    expect(await deflateRawStreams(doc)).toBe(1);
    const s = doc.context.lookup(ref) as PDFRawStream;
    expect(s.dict.get(PDFName.of('Filter'))).toBe(PDFName.of('FlateDecode'));
    expect(s.getContents().length).toBeLessThan(text.length / 10);
    await PDFDocument.load(await doc.save());
  });

  it('opens a protected PDF with its password and saves it unprotected', async () => {
    const doc = await loadForEdit(fixture('sample-locked.pdf'), 'secret');
    const again = await PDFDocument.load(await doc.save({ useObjectStreams: true }));
    expect(again.isEncrypted).toBe(false);
    expect(again.getPageCount()).toBe(1);
  });

  it('rejects a wrong password', async () => {
    await expect(loadForEdit(fixture('sample-locked.pdf'), 'nope')).rejects.toThrow();
  });

  it('keeps a normal PDF intact', async () => {
    const doc = await loadForEdit(fixture('sample.pdf'));
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getTitle()).toBe('Sample A');
  });
});
