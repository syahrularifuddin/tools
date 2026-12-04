import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { buildPdf, readFields } from './flatten';
import { insertBlank, rotatePage, startDoc, type Doc, type Obj } from './logic';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));
const counter = () => { let n = 1; return () => n++; };
const obj = (o: Partial<Obj>): Obj => ({ id: 900, page: 1, kind: 'rect', x: 10, y: 20, w: 100, h: 50, color: '#d92d20', width: 2, ...o });

describe('flatten', () => {
  it('reads the fixture form field', async () => {
    const f = await readFields(fixture('sample.pdf'), '');
    expect(f.map((x) => [x.name, x.kind])).toContainEqual(['name', 'text']);
  });

  it('draws objects, fills fields and keeps the form when pages are unchanged', async () => {
    const bytes = fixture('sample.pdf');
    const src = await PDFDocument.load(bytes);
    const sizes = src.getPages().map((p) => { const s = p.getSize(); return { width: s.width, height: s.height }; });
    const fields = await readFields(bytes, '');
    const doc: Doc = { ...startDoc(sizes, counter()), objs: [] };
    doc.objs = [
      obj({ page: 1 }), obj({ id: 901, page: 1, kind: 'text', text: 'Hi ✓', size: 12, font: 'times' }),
      obj({ id: 902, page: 2, kind: 'arrow', w: -40, h: 30 }), obj({ id: 903, page: 2, kind: 'pen', pts: [0, 0, 1, 1] }),
      obj({ id: 904, page: 3, kind: 'note', text: 'Check this', size: 11 }), obj({ id: 905, page: 3, kind: 'highlight' }),
      obj({ id: 906, page: 3, kind: 'whiteout' }), obj({ id: 907, page: 3, kind: 'underline' }), obj({ id: 908, page: 3, kind: 'ellipse' }),
    ];
    const r = await buildPdf({ bytes, password: '', total: 3, doc, images: {}, fields, values: { name: 'Ada' }, flattenForm: false, stamp: null });
    expect(r).toMatchObject({ pages: 3, replaced: 1, filled: 1, failed: [] });
    const out = await PDFDocument.load(r.bytes);
    expect(out.getForm().getTextField('name').getText()).toBe('Ada');
    expect(out.getPageCount()).toBe(3);
  });

  it('applies page changes through buildFromPlan, then stamps a watermark', async () => {
    const bytes = fixture('sample.pdf');
    const src = await PDFDocument.load(bytes);
    const sizes = src.getPages().map((p) => { const s = p.getSize(); return { width: s.width, height: s.height }; });
    const next = counter();
    let doc = startDoc(sizes, next);
    doc = insertBlank(rotatePage(doc, 2, 90), 3, next);
    doc = { ...doc, objs: [obj({ page: 2 })] };
    const r = await buildPdf({
      bytes, password: '', total: 3, doc, images: {}, fields: [], values: {}, flattenForm: false,
      stamp: { text: 'DRAFT', pos: 'mc', size: 40, angle: 45, opacity: 0.2, color: '#808080', font: 'helvetica-bold' },
    });
    const out = await PDFDocument.load(r.bytes);
    expect(r.pages).toBe(4);
    expect(out.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90, 0, 0]);
  });

  it('opens a locked PDF with its password and saves it unlocked', async () => {
    const bytes = fixture('sample-locked.pdf');
    const doc: Doc = { pages: [{ id: 1, src: 1, rotate: 0, size: { width: 612, height: 792 } }], objs: [obj({})] };
    const r = await buildPdf({ bytes, password: 'secret', total: 1, doc, images: {}, fields: [], values: {}, flattenForm: false, stamp: null });
    const out = await PDFDocument.load(r.bytes);
    expect(out.isEncrypted).toBe(false);
  });
});
