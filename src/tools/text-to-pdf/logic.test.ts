import { describe, expect, it } from 'vitest';
import { PDFDocument } from '@cantoo/pdf-lib';
import { asPaper, linesPerPage, paginate, paperSize, validate, wrapText } from './logic';
import { textToPdf } from './make';

const chars = (s: string) => s.length; // 1 unit per character

describe('wrapText', () => {
  it('wraps at spaces and keeps line breaks', () => {
    expect(wrapText('aaa bbb ccc', 7, chars)).toEqual(['aaa bbb', 'ccc']);
    expect(wrapText('one\n\ntwo', 10, chars)).toEqual(['one', '', 'two']);
    expect(wrapText('a\r\nb', 10, chars)).toEqual(['a', 'b']);
  });

  it('splits words longer than a line', () => {
    expect(wrapText('abcdefghij', 4, chars)).toEqual(['abcd', 'efgh', 'ij']);
    expect(wrapText('xy abcdefgh', 4, chars)).toEqual(['xy', 'abcd', 'efgh']);
  });

  it('keeps inner and leading spaces, drops spaces at a wrap', () => {
    expect(wrapText('  indented', 20, chars)).toEqual(['  indented']);
    expect(wrapText('aa  bb', 3, chars)).toEqual(['aa', 'bb']);
    expect(wrapText('\tx', 20, chars)).toEqual(['    x']);
    expect(wrapText('trailing   ', 20, chars)).toEqual(['trailing']);
  });

  it('empty text has no lines', () => {
    expect(wrapText('', 10, chars)).toEqual([]);
  });
});

describe('pages', () => {
  it('lines per page and pagination', () => {
    expect(linesPerPage(842, 72, 14.4)).toBe(48);
    expect(linesPerPage(100, 60, 12)).toBe(1);
    expect(paginate(['a', 'b', 'c'], 2)).toEqual([['a', 'b'], ['c']]);
    expect(paginate([], 40)).toEqual([[]]);
  });

  it('paper sizes', () => {
    expect(paperSize('letter', 'landscape')).toEqual([792, 612]);
    expect(paperSize(asPaper('nope'), 'portrait')).toEqual([595.28, 841.89]);
  });

  it('validates', () => {
    expect(validate({ size: 11, lineHeight: 1.4, margin: 57, page: [595, 842] })).toBeNull();
    expect(validate({ size: 2, lineHeight: 1.4, margin: 57, page: [595, 842] })).toMatch(/Font size/);
    expect(validate({ size: 11, lineHeight: 5, margin: 57, page: [595, 842] })).toMatch(/Line spacing/);
    expect(validate({ size: 11, lineHeight: 1.4, margin: 300, page: [595, 842] })).toMatch(/no room/);
    expect(validate({ size: 11, lineHeight: 1.4, margin: NaN, page: [595, 842] })).toMatch(/Margin/);
  });
});

describe('textToPdf', () => {
  it('makes pages and replaces characters the font cannot draw', async () => {
    const text = Array.from({ length: 120 }, (_, i) => `Line ${i + 1} 世`).join('\n');
    const r = await textToPdf(text, { font: 'courier', size: 12, lineHeight: 1.2, margin: 72, page: [612, 792], title: 'notes' });
    expect(r.pages).toBe(3); // 648 / 14.4 = 45 lines a page
    expect(r.replaced).toBe(120);
    const doc = await PDFDocument.load(r.bytes);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getTitle()).toBe('notes');
  });
});
