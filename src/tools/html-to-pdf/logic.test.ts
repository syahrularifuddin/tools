import { describe, expect, it } from 'vitest';
import { wrapRuns, wrapCode, layout, toWinAnsi, sanitizeBlocks, pdfName, firstLine, validate, fontOf, mmToPt, type Block, type Measure, type Item } from './logic';

// Fake monospace font: every character is half the font size wide, whatever the style.
const m: Measure = (t, _f, size) => Array.from(t).length * size * 0.5;
const cp = (...c: number[]) => String.fromCodePoint(...c);
const texts = (items: Item[]) => items.filter((i) => i.kind === 'text').map((i) => (i.kind === 'text' ? i.text : ''));

describe('wrapRuns', () => {
  it('wraps at word boundaries to the exact width', () => {
    const lines = wrapRuns([{ text: 'aa bb cc' }], 10, 25, m);
    expect(lines.map((l) => l.map((s) => s.text).join(''))).toEqual(['aa bb', 'cc']);
  });
  it('collapses whitespace and drops leading spaces', () => {
    const lines = wrapRuns([{ text: '   aa  \t bb  ' }], 10, 100, m);
    expect(lines).toHaveLength(1);
    expect(lines[0][0].text).toBe('aa bb');
  });
  it('keeps styled segments with x offsets', () => {
    const [line] = wrapRuns([{ text: 'aa ' }, { text: 'bb', bold: true }, { text: ' cc', italic: true }], 10, 100, m);
    expect(line).toEqual([
      { text: 'aa ', font: 'regular', x: 0 },
      { text: 'bb', font: 'bold', x: 15 },
      { text: ' cc', font: 'italic', x: 25 },
    ]);
  });
  it('splits words longer than a line by character', () => {
    const lines = wrapRuns([{ text: 'abcdefghij' }], 10, 20, m);
    expect(lines.map((l) => l[0].text)).toEqual(['abcd', 'efgh', 'ij']);
  });
  it('honours forced line breaks and empty input', () => {
    expect(wrapRuns([{ text: 'a\nb' }], 10, 100, m).map((l) => l.map((s) => s.text).join(''))).toEqual(['a', 'b']);
    expect(wrapRuns([], 10, 100, m)).toEqual([[]]);
  });
});

describe('wrapCode', () => {
  it('keeps lines and indentation, expands tabs, splits long lines', () => {
    expect(wrapCode('a\n\tb\n\n', 10, 100, m)).toEqual(['a', '    b', '']);
    expect(wrapCode('abcdefgh', 10, 20, m)).toEqual(['abcd', 'efgh']);
  });
});

describe('layout', () => {
  const o = { pageWidth: 200, pageHeight: 200, margin: 20, fontSize: 10, lineHeight: 1.5, pageNumbers: false };
  const p = (text: string): Block => ({ type: 'text', style: 'p', runs: [{ text }] });

  it('places a paragraph at the margin with its baseline inside the line box', () => {
    const { pages } = layout([p('aa')], o, m);
    expect(pages[0]).toEqual([{ kind: 'text', x: 20, y: 30.5, text: 'aa', font: 'regular', size: 10 }]);
  });
  it('indents list items and hangs the marker before the text', () => {
    const { pages } = layout([{ type: 'text', style: 'li', runs: [{ text: 'one' }], indent: 1, marker: '1.' }], o, m);
    const [marker, text] = pages[0];
    expect(text).toMatchObject({ x: 36, text: 'one' });
    expect(marker).toMatchObject({ x: 21.5, text: '1.' });
  });
  it('wrapped list lines align with the text, not the marker', () => {
    const { pages } = layout([{ type: 'text', style: 'li', runs: [{ text: 'a'.repeat(40) }], indent: 1, marker: '-' }], o, m);
    const xs = pages[0].filter((i) => i.kind === 'text').map((i) => (i.kind === 'text' ? i.x : 0));
    expect(xs.slice(1)).toEqual([36, 36]); // 144 pt wide = 28 characters per line
  });
  it('scales headings and makes them bold', () => {
    const { pages } = layout([{ type: 'text', style: 'h1', runs: [{ text: 'Hi' }] }], o, m);
    expect(pages[0][0]).toMatchObject({ font: 'bold', size: 19 });
  });
  it('breaks pages: 7 one-line paragraphs fit on a 200 pt page', () => {
    const { pages } = layout(Array.from({ length: 20 }, (_, i) => p(`p${i}`)), o, m);
    expect(pages.map((pg) => pg.length)).toEqual([7, 7, 6]);
    expect(pages[1][0]).toMatchObject({ text: 'p7', y: 30.5 });
  });
  it('keeps a heading with the line after it', () => {
    const blocks: Block[] = [...Array.from({ length: 6 }, (_, i) => p(`p${i}`)), { type: 'text', style: 'h2', runs: [{ text: 'Head' }] }, p('body')];
    const { pages } = layout(blocks, o, m);
    expect(texts(pages[0])).toHaveLength(6);
    expect(texts(pages[1])).toEqual(['Head', 'body']);
  });
  it('draws rules, quote bars and code backgrounds', () => {
    const { pages } = layout([
      { type: 'hr' },
      { type: 'text', style: 'p', runs: [{ text: 'q' }], indent: 1, quote: true },
      { type: 'code', text: 'x = 1' },
    ], o, m);
    expect(pages[0].filter((i) => i.kind === 'line')).toHaveLength(2);
    expect(pages[0].some((i) => i.kind === 'rect')).toBe(true);
    expect(pages[0].find((i) => i.kind === 'text' && i.text === 'q')).toMatchObject({ muted: true });
  });
  it('adds centred page numbers', () => {
    const { pages } = layout(Array.from({ length: 8 }, (_, i) => p(`p${i}`)), { ...o, pageNumbers: true }, m);
    const last = pages[0][pages[0].length - 1];
    expect(last).toMatchObject({ kind: 'text', text: `1 / ${pages.length}`, size: 8 });
    expect(last.kind === 'text' && last.x).toBe((200 - 5 * 4) / 2);
  });
  it('empty input gives one blank page', () => {
    expect(layout([], o, m).pages).toEqual([[]]);
  });
});

describe('toWinAnsi', () => {
  it('keeps Latin-1 and the WinAnsi punctuation', () => {
    const s = `caf${cp(0xe9)} ${cp(0x201c)}q${cp(0x201d)} a${cp(0x2014)}b 5${cp(0x20ac)} ${cp(0x2022)}`;
    expect(toWinAnsi(s)).toEqual({ text: s, replaced: 0 });
  });
  it('maps look-alikes, odd spaces and accents without a precomposed form', () => {
    expect(toWinAnsi(`a${cp(0x2192)}b ${cp(0x2264)} c${cp(0x2009)}d${cp(0x200b)}`).text).toBe('a->b <= c d');
    expect(toWinAnsi(`Erd${cp(0x151)}s`)).toEqual({ text: 'Erdos', replaced: 0 });
    expect(toWinAnsi(cp(0x65, 0x301)).text).toBe(cp(0xe9));
  });
  it('replaces what cannot be shown and counts it', () => {
    expect(toWinAnsi(`ok ${cp(0x4e2d, 0x6587)} ${cp(0x1f600)}`)).toEqual({ text: 'ok ?? ?', replaced: 3 });
    expect(toWinAnsi('')).toEqual({ text: '', replaced: 0 });
  });
  it('sanitises every block', () => {
    const r = sanitizeBlocks([{ type: 'text', style: 'p', runs: [{ text: cp(0x4e2d) }] }, { type: 'code', text: `x${cp(0x4e2d)}` }, { type: 'hr' }]);
    expect(r.replaced).toBe(2);
  });
});

describe('helpers', () => {
  it('names the output', () => {
    expect(pdfName('notes.md')).toBe('notes.pdf');
    expect(pdfName('report.final.docx')).toBe('report.final.pdf');
    expect(pdfName('')).toBe('document.pdf');
    expect(pdfName(null)).toBe('document.pdf');
  });
  it('finds a title', () => {
    expect(firstLine([{ type: 'text', style: 'p', runs: [{ text: 'intro' }] }, { type: 'text', style: 'h2', runs: [{ text: ' Big ' }, { text: 'Title', bold: true }] }])).toBe('Big Title');
    expect(firstLine([])).toBe('');
  });
  it('validates options and fonts', () => {
    expect(validate({ fontSize: 11, margin: 56, pageWidth: 595, pageHeight: 842 })).toBeNull();
    expect(validate({ fontSize: NaN, margin: 56, pageWidth: 595, pageHeight: 842 })).toMatch(/Font size/);
    expect(validate({ fontSize: 11, margin: 290, pageWidth: 595, pageHeight: 842 })).toMatch(/too large/);
    expect(fontOf({ text: '', bold: true, italic: true })).toBe('boldItalic');
    expect(fontOf({ text: '', bold: true, code: true })).toBe('mono');
    expect(mmToPt(25.4)).toBe(72);
  });
});
