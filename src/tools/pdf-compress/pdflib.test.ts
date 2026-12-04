import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { loadForEdit, dropUnreachable, deflateRawStreams, dropOrphanPages } from './pdflib';

/** Two pages: page 1 says SECRET (uncompressed), page 2 links to page 1 by /Dest, GoTo action and /P. */
async function linkedPair(): Promise<PDFDocument> {
  const doc = await PDFDocument.create();
  const [p1, p2] = [doc.addPage([100, 100]), doc.addPage([100, 100])];
  p1.node.set(PDFName.of('Contents'), doc.context.register(doc.context.stream('BT (SECRET) Tj ET')));
  const link = (extra: Record<string, unknown>) => doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 10, 10], ...extra }));
  p2.node.set(PDFName.of('Annots'), doc.context.obj([
    link({ Dest: [p1.ref, 'Fit'] }),
    link({ A: { S: 'GoTo', D: [p1.ref, 'Fit'] } }),
    link({ P: p1.ref }),
  ]));
  return doc;
}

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

  it('a kept page linking to a left-out page does not drag it into the file', async () => {
    const out = await PDFDocument.create();
    const [p] = await out.copyPages(await linkedPair(), [1]);
    out.addPage(p);
    expect(await dropOrphanPages(out)).toBeGreaterThan(0);
    const bytes = await out.save({ useObjectStreams: false });
    expect(new TextDecoder('latin1').decode(bytes)).not.toContain('SECRET');
    const again = await PDFDocument.load(bytes);
    const pages = again.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && o.get(PDFName.of('Type')) === PDFName.of('Page'));
    expect(pages.length).toBe(1);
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
    expect(again.getTitle()).toBe('Locked');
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
