import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import {
  PAPERS, asPaper, bookletSheets, contentBox, fitInto, growBox, marginsPt, mmToPt, nupLayout, paperName, placePage, ptToMm,
  resizePlan, shrinkBox, visualSize, visualToUser,
} from './logic';
import { addMargins, cropPages, flattenForm, makeBooklet, makeNup, resizePages } from './pdf';
import { loadPdf, savePdf } from '../pdf-organizer/pages';

const fixture = (n: string) => new Uint8Array(fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures', n)));
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.01);

describe('units and paper', () => {
  it('converts mm and points', () => {
    close(mmToPt(25.4), 72);
    close(mmToPt(210), 595.28);
    close(ptToMm(72), 25.4);
    expect(asPaper('Legal')).toBe('Legal');
    expect(asPaper('junk')).toBe('A4');
    expect(paperName(842, 595)).toBe('A4');
    expect(paperName(612, 792)).toBe('Letter');
    expect(paperName(500, 500)).toBeNull();
  });

  it('margins in mm, with errors', () => {
    const r = marginsPt({ top: 10, right: 0, bottom: 25.4, left: 5 });
    close(r.m!.bottom, 72);
    expect(marginsPt({ top: NaN, right: 0, bottom: 0, left: 0 }).error).toMatch(/millimetres/);
    expect(marginsPt({ top: -1, right: 0, bottom: 0, left: 0 }).error).toMatch(/negative/);
    expect(marginsPt({ top: 900, right: 0, bottom: 0, left: 0 }).error).toMatch(/under/);
  });
});

describe('boxes and rotation', () => {
  const m = { top: 1, right: 2, bottom: 3, left: 4 };
  it('maps visual sides to the page sides', () => {
    expect(visualToUser(m, 0)).toEqual(m);
    // Rotate 90 clockwise: the page's left edge is shown on top.
    expect(visualToUser(m, 90)).toEqual({ left: 1, top: 2, right: 3, bottom: 4 });
    expect(visualToUser(m, 180)).toEqual({ bottom: 1, left: 2, top: 3, right: 4 });
    expect(visualToUser(m, 270)).toEqual({ right: 1, bottom: 2, left: 3, top: 4 });
    expect(visualToUser(m, -90)).toEqual(visualToUser(m, 270));
  });

  it('shrinks and grows', () => {
    const b = { x: 0, y: 0, w: 100, h: 200 };
    expect(shrinkBox(b, m)).toEqual({ x: 4, y: 3, w: 94, h: 196 });
    expect(shrinkBox(b, { top: 0, right: 60, bottom: 0, left: 40 })).toBeNull();
    expect(growBox(b, m)).toEqual({ x: -4, y: -3, w: 106, h: 204 });
    expect(visualSize(100, 200, 90)).toEqual([200, 100]);
    expect(visualSize(100, 200, 180)).toEqual([100, 200]);
  });

  it('fits and centres', () => {
    expect(fitInto(100, 100, 50, 25)).toEqual({ scale: 2, x: 0, y: 25 });
    expect(fitInto(100, 100, 0, 25).scale).toBe(0);
  });

  it('places rotated pages upright in their cell', () => {
    // Page 100 × 200 with /Rotate 90 shows as 200 × 100; scaled by 0.5 its visual box is 100 × 50 at (10, 20).
    expect(placePage(10, 20, 0.5, 100, 200, 90)).toEqual({ x: 10, y: 70, rotate: -90 });
    expect(placePage(10, 20, 0.5, 100, 200, 180)).toEqual({ x: 60, y: 120, rotate: 180 });
    expect(placePage(10, 20, 0.5, 100, 200, 270)).toEqual({ x: 110, y: 20, rotate: 90 });
    expect(placePage(10, 20, 0.5, 100, 200, 0)).toEqual({ x: 10, y: 20, rotate: 0 });
  });
});

describe('n-up layout', () => {
  const [w, h] = PAPERS.A4;
  it('2-up portrait pages go side by side on a landscape sheet', () => {
    const l = nupLayout(2, PAPERS.A4, w, h);
    expect(l.sheet).toEqual([h, w]);
    expect([l.cols, l.rows]).toEqual([2, 1]);
    close(l.scale, 1 / Math.SQRT2);
    expect(l.cells[0].x).toBe(0);
    close(l.cells[1].x, h / 2);
  });

  it('4-up is 2 × 2 portrait at half size, reading order top-left first', () => {
    const l = nupLayout(4, PAPERS.A4, w, h);
    expect(l.sheet).toEqual([w, h]);
    expect([l.cols, l.rows]).toEqual([2, 2]);
    close(l.scale, 0.5);
    close(l.cells[0].y, h / 2);
    close(l.cells[2].y, 0);
  });

  it('6, 8, 9, 16 and margins', () => {
    expect([nupLayout(6, PAPERS.A4, w, h)].map((l) => [l.cols, l.rows, l.sheet[0] > l.sheet[1]])).toEqual([[3, 2, true]]);
    expect([nupLayout(8, PAPERS.A4, w, h)].map((l) => [l.cols, l.rows, l.sheet[0] > l.sheet[1]])).toEqual([[4, 2, true]]);
    expect([nupLayout(9, PAPERS.A4, w, h)].map((l) => [l.cols, l.rows, l.sheet[0] > l.sheet[1]])).toEqual([[3, 3, false]]);
    expect([nupLayout(16, PAPERS.A4, w, h)].map((l) => [l.cols, l.rows])).toEqual([[4, 4]]);
    const m = nupLayout(4, PAPERS.A4, w, h, 20, 10);
    close(m.cells[0].x, 20);
    close(m.cells[1].x, 20 + (w - 50) / 2 + 10);
    expect(nupLayout(4, PAPERS.A4, w, h, 400).cells).toEqual([]);
  });
});

describe('booklet order', () => {
  it('pads to a multiple of 4', () => {
    expect(bookletSheets(8)).toEqual([[8, 1], [2, 7], [6, 3], [4, 5]]);
    expect(bookletSheets(4)).toEqual([[4, 1], [2, 3]]);
    expect(bookletSheets(3)).toEqual([[0, 1], [2, 3]]);
    expect(bookletSheets(5)).toEqual([[0, 1], [2, 0], [0, 3], [4, 5]]);
    expect(bookletSheets(0)).toEqual([]);
  });
});

describe('resize plan', () => {
  it('Letter onto A4 keeps proportions and centres', () => {
    const r = resizePlan({ x: 0, y: 0, w: 612, h: 792 }, 0, PAPERS.A4, 'auto');
    expect([r.W, r.H]).toEqual(PAPERS.A4);
    close(r.s, 595.28 / 612);
    close(r.tx, 0);
    close(r.ty, (841.89 - 792 * r.s) / 2);
  });

  it('auto follows the page as shown, including /Rotate', () => {
    expect(resizePlan({ x: 0, y: 0, w: 842, h: 595 }, 0, PAPERS.A5, 'auto').W).toBe(595.28);
    // A portrait page shown landscape (Rotate 90) gets a landscape sheet, which is portrait in its own axes.
    const r = resizePlan({ x: 0, y: 0, w: 595, h: 842 }, 90, PAPERS.A3, 'auto');
    expect([r.W, r.H]).toEqual(PAPERS.A3);
    expect(resizePlan({ x: 0, y: 0, w: 595, h: 842 }, 0, PAPERS.A4, 'landscape').W).toBe(841.89);
  });
});

describe('content box', () => {
  it('finds the ink and reports blank pages', () => {
    const w = 10, h = 8, px = new Uint8ClampedArray(w * h * 4).fill(255);
    expect(contentBox(px, w, h)).toBeNull();
    for (const [x, y] of [[2, 1], [6, 5]]) px.set([0, 0, 0, 255], (y * w + x) * 4);
    expect(contentBox(px, w, h)).toEqual({ top: 1, right: 3, bottom: 2, left: 2 });
  });
});

describe('pdf-lib operations', () => {
  const load = () => loadPdf(fixture('sample.pdf'));
  const reopen = async (d: PDFDocument) => PDFDocument.load(await savePdf(d));

  it('n-up 2 makes 2 landscape sheets from 3 pages', async () => {
    const out = await reopen(await makeNup(await load(), 2, PAPERS.A4, 0, 0, true));
    expect(out.getPageCount()).toBe(2);
    expect(out.getPage(0).getWidth()).toBeGreaterThan(out.getPage(0).getHeight());
    expect(out.getTitle()).toBe('Sample A');
  });

  it('booklet of 3 pages is 2 sides', async () => {
    expect((await reopen(await makeBooklet(await load(), PAPERS.A4, 0, false))).getPageCount()).toBe(2);
  });

  it('crops, adds margins and resizes', async () => {
    const d = await load();
    d.getPage(1).setRotation(degrees(90));
    expect(cropPages(d, () => ({ top: 10, right: 0, bottom: 0, left: 0 }))).toEqual([]);
    expect(d.getPage(0).getCropBox()).toEqual({ x: 0, y: 0, width: 595, height: 832 });
    expect(d.getPage(1).getCropBox()).toEqual({ x: 10, y: 0, width: 585, height: 842 });
    expect(cropPages(d, (i) => (i === 2 ? { top: 900, right: 0, bottom: 0, left: 0 } : null))).toEqual([3]);
    addMargins(d, { top: 0, right: 0, bottom: 20, left: 0 });
    expect(d.getPage(0).getMediaBox()).toEqual({ x: 0, y: -20, width: 595, height: 852 });
    await resizePages(d, PAPERS.Letter, 'portrait');
    const out = await reopen(d);
    expect(out.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
    expect(out.getPage(1).getSize()).toEqual({ width: 792, height: 612 }); // shown portrait through Rotate 90
  });

  it('flattens the form field', async () => {
    const d = await load();
    expect(flattenForm(d)).toBe(1);
    expect((await reopen(d)).getForm().getFields().length).toBe(0);
    expect(flattenForm(d)).toBe(0);
  });
});
