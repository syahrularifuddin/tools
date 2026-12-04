import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, PDFName } from '@cantoo/pdf-lib';
import { buildFromPlan, loadPdf, savePdf } from './pages';
import { duplicatePlan, interleavePlan, pickPlan, rotatePlan } from './logic';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));
const reopen = async (d: PDFDocument) => PDFDocument.load(await savePdf(d));

describe('buildFromPlan', () => {
  it('a deleted page does not survive when a kept page links to it', async () => {
    const src = await PDFDocument.create();
    const [p1, p2] = [src.addPage([100, 100]), src.addPage([100, 100])];
    p1.node.set(PDFName.of('Contents'), src.context.register(src.context.stream('BT (DELETED) Tj ET')));
    p2.node.set(PDFName.of('Annots'), src.context.obj([src.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 9, 9], Dest: [p1.ref, 'Fit'] })]));
    const bytes = await (await buildFromPlan([src], pickPlan([2]))).save({ useObjectStreams: false });
    expect(new TextDecoder('latin1').decode(bytes)).not.toContain('DELETED');
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });

  it('extracts pages and keeps the metadata', async () => {
    const out = await reopen(await buildFromPlan([await loadPdf(fixture('sample.pdf'))], pickPlan([3, 1])));
    expect(out.getPageCount()).toBe(2);
    expect(out.getTitle()).toBe('Sample A');
    expect(out.getAuthor()).toBe('Halo Tools tests');
  });

  it('rotates on top of the page rotation and inserts sized blanks', async () => {
    const src = await loadPdf(fixture('sample.pdf'));
    const plan = rotatePlan(3, [2], 90);
    plan.push({ page: null }, { page: null, size: [100, 200] });
    const out = await reopen(await buildFromPlan([src], plan));
    expect(out.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90, 0, 0, 0]);
    expect(out.getPage(3).getSize()).toEqual({ width: 595, height: 842 });
    expect(out.getPage(4).getSize()).toEqual({ width: 100, height: 200 });
  });

  it('duplicates pages and interleaves two documents', async () => {
    const a = await loadPdf(fixture('sample.pdf'));
    const b = await loadPdf(fixture('sample-2.pdf'));
    expect((await reopen(await buildFromPlan([a], duplicatePlan(3, [1], 2, 'end')))).getPageCount()).toBe(5);
    expect((await reopen(await buildFromPlan([a, b], interleavePlan(3, 2, true)))).getPageCount()).toBe(5);
  });

  it('opens a protected file with its password, output is unprotected', async () => {
    const out = await reopen(await buildFromPlan([await loadPdf(fixture('sample-locked.pdf'), 'secret')], pickPlan([1])));
    expect(out.isEncrypted).toBe(false);
    expect(out.getPageCount()).toBe(1);
  });
});
