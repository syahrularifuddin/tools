import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { asFont, batesLabel, fillTemplate, formatDate, hexToRgb01, mmToPt, pageVars, placeText, todayIso, toWinAnsi } from './logic';
import { applyStamps } from './stamp';

const close = (a: { x: number; y: number }, x: number, y: number) => {
  expect(a.x).toBeCloseTo(x, 6);
  expect(a.y).toBeCloseTo(y, 6);
};

describe('templates', () => {
  it('fills known tokens and leaves the rest', () => {
    expect(fillTemplate('Page {n} of {total}', { n: 2, total: 9 })).toBe('Page 2 of 9');
    expect(fillTemplate('{x} {n}{n}', { n: 1 })).toBe('{x} 11');
    expect(fillTemplate('', { n: 1 })).toBe('');
  });

  it('page numbers start where asked', () => {
    expect(pageVars(0, 3, 1)).toEqual({ n: 1, total: 3 });
    expect(pageVars(2, 3, 5)).toEqual({ n: 7, total: 7 });
  });

  it('Bates labels are zero-padded and run on', () => {
    expect(batesLabel('ABC', 1, 0, 6)).toBe('ABC000001');
    expect(batesLabel('ABC', 1, 41, 6, '-X')).toBe('ABC000042-X');
    expect(batesLabel('', 1234567, 0, 4)).toBe('1234567');
    expect(batesLabel('P', 5, 0, 0)).toBe('P5');
  });
});

describe('dates', () => {
  it('formats without time zone drift', () => {
    expect(formatDate('2026-12-04', 'long')).toBe('4 December 2026');
    expect(formatDate('2026-12-04', 'us-long')).toBe('December 4, 2026');
    expect(formatDate('2026-01-09', 'dmy')).toBe('09/01/2026');
    expect(formatDate('2026-01-09', 'mdy')).toBe('01/09/2026');
    expect(formatDate('2026-01-09', 'dot')).toBe('09.01.2026');
    expect(formatDate('2024-02-29', 'iso')).toBe('2024-02-29');
  });

  it('rejects impossible dates and junk', () => {
    expect(formatDate('2023-02-29', 'iso')).toBe('');
    expect(formatDate('2026-13-01', 'iso')).toBe('');
    expect(formatDate('', 'iso')).toBe('');
    expect(formatDate('4/12/2026', 'iso')).toBe('');
  });

  it('today is local', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('characters and colours', () => {
  it('keeps WinAnsi text and replaces the rest', () => {
    expect(toWinAnsi('Café – “ok” €5')).toEqual({ text: 'Café – “ok” €5', replaced: 0 });
    expect(toWinAnsi('Halo 世界 ✓')).toEqual({ text: 'Halo ?? ?', replaced: 3 });
    expect(toWinAnsi('a\nb\tc')).toEqual({ text: 'a b c', replaced: 0 });
    expect(toWinAnsi('😀').replaced).toBe(1);
  });

  it('parses hex colours', () => {
    expect(hexToRgb01('#ff0000')).toEqual({ r: 1, g: 0, b: 0 });
    expect(hexToRgb01('fff')).toEqual({ r: 1, g: 1, b: 1 });
    expect(hexToRgb01('#12345')).toBeNull();
    expect(hexToRgb01('red')).toBeNull();
  });

  it('fonts and units', () => {
    expect(asFont('times-bold')).toBe('times-bold');
    expect(asFont('comic')).toBe('helvetica');
    expect(mmToPt(25.4)).toBe(72);
  });
});

describe('placeText', () => {
  const box = { x: 0, y: 0, width: 600, height: 800 };

  it('anchors on an unrotated page', () => {
    close(placeText(box, 0, 'bl', 100, 10, 20), 20, 20);
    close(placeText(box, 0, 'tr', 100, 10, 20), 480, 770);
    close(placeText(box, 0, 'mc', 100, 10, 0), 250, 395);
    close(placeText(box, 0, 'bc', 100, 10, 36), 250, 36);
  });

  it('honours the crop box origin', () => {
    close(placeText({ x: 50, y: 30, width: 600, height: 800 }, 0, 'bl', 100, 10, 20), 70, 50);
  });

  it('centres rotated text on its anchor', () => {
    const p = placeText(box, 0, 'mc', 100, 10, 0, 90);
    // turned 90°: the baseline runs up the page, centred at (300, 400)
    close(p, 305, 350);
    expect(p.angle).toBe(90);
    const d = placeText(box, 0, 'mc', 100, 0, 0, 45);
    close(d, 300 - 50 * Math.SQRT1_2, 400 - 50 * Math.SQRT1_2);
  });

  it('maps displayed corners on rotated pages', () => {
    // /Rotate 90: displayed page is 800 wide, 600 tall; its bottom-left is the user top-left (0, 600)
    const r90 = placeText(box, 90, 'bl', 100, 10, 0);
    close(r90, 600, 0);
    expect(r90.angle).toBe(90);
    // displayed top-left at /Rotate 90 is the user bottom-left (text baseline is 10 below the top)
    close(placeText(box, 90, 'tl', 100, 0, 0), 0, 0);
    const r180 = placeText(box, 180, 'bl', 100, 10, 0);
    close(r180, 600, 800);
    expect(r180.angle).toBe(180);
    const r270 = placeText(box, 270, 'bl', 100, 0, 0);
    close(r270, 0, 800);
    expect(r270.angle).toBe(270);
    expect(placeText(box, -90, 'bl', 1, 1, 0).angle).toBe(270);
  });
});

describe('applyStamps', () => {
  it('stamps chosen pages of a real PDF', async () => {
    const bytes = fs.readFileSync(path.resolve(import.meta.dirname, '../../../e2e/fixtures/sample.pdf'));
    const doc = await PDFDocument.load(bytes);
    const replaced = await applyStamps(doc, [1, 3], [{ text: 'Page {n} of {total} ✓', pos: 'bc', size: 10, angle: 0, opacity: 1, color: '#000', font: 'helvetica' }], 36, (k) => pageVars(k, 2, 1));
    expect(replaced).toBe(2);
    const again = await PDFDocument.load(await doc.save());
    expect(again.getPageCount()).toBe(3);
  });
});
