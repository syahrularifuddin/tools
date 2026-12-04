import { describe, expect, it } from 'vitest';
import { toItem, groupLines, paragraphs, pageText, joinPages, bodySize, headingLevel, toHtml, htmlDocument, type Item } from './logic';

const it_ = (str: string, x: number, y: number, size = 12, eol = false, w = str.length * size * 0.5): Item => ({ str, x, y, w, size, eol });

describe('toItem', () => {
  it('reads position and font size from the transform', () => {
    expect(toItem({ str: 'Hi', transform: [24, 0, 0, 24, 60, 760], width: 30, height: 24, hasEOL: false }))
      .toEqual({ str: 'Hi', x: 60, y: 760, w: 30, size: 24, eol: false });
    expect(toItem({ str: 'r', transform: [0, 10, -10, 0, 5, 5], width: 4, height: 10, hasEOL: true }).size).toBe(10);
  });
});

describe('groupLines', () => {
  it('splits on baseline changes and joins pieces on one line', () => {
    const lines = groupLines([it_('Sample A: page 1', 60, 760, 24), it_('Invoice', 60, 720), it_('number', 108, 720)]);
    expect(lines.map((l) => l.text)).toEqual(['Sample A: page 1', 'Invoice number']);
    expect(lines[0].size).toBe(24);
  });
  it('does not add a space for touching pieces (kerned words)', () => {
    expect(groupLines([it_('Hel', 0, 100, 12, false, 18), it_('lo', 18.5, 100)])[0].text).toBe('Hello');
  });
  it('breaks after end-of-line items even on the same baseline', () => {
    expect(groupLines([it_('one', 0, 100, 12, true), it_('', 0, 100, 0, true), it_('two', 0, 100)]).map((l) => l.text)).toEqual(['one', 'two']);
  });
  it('drops empty and whitespace-only lines, collapses spaces', () => {
    expect(groupLines([it_('  ', 0, 50), it_('a   b', 0, 30)]).map((l) => l.text)).toEqual(['a b']);
    expect(groupLines([])).toEqual([]);
  });
});

describe('paragraphs', () => {
  const ln = (text: string, y: number, size = 12) => ({ text, y, size });
  it('keeps evenly spaced lines together and splits at big gaps', () => {
    const b = paragraphs([ln('First line of a', 700), ln('paragraph.', 686), ln('Next para', 650), ln('goes on.', 636)]);
    expect(b.map((x) => x.text)).toEqual(['First line of a paragraph.', 'Next para goes on.']);
    expect(b[0].lines).toEqual(['First line of a', 'paragraph.']);
  });
  it('splits on a font size change and joins hyphenated words', () => {
    const b = paragraphs([ln('Title', 760, 24), ln('An exam-', 730), ln('ple here', 716)]);
    expect(b.map((x) => x.text)).toEqual(['Title', 'An example here']);
    expect(b[0].size).toBe(24);
  });
  it('a jump back up the page starts a new paragraph (next column)', () => {
    expect(paragraphs([ln('left', 700), ln('col', 686), ln('right', 700)]).length).toBe(2);
  });
});

describe('text output', () => {
  const blocks = paragraphs([{ text: 'A', y: 700, size: 12 }, { text: 'B', y: 600, size: 12 }]);
  it('page text keeps a blank line between paragraphs', () => {
    expect(pageText(blocks)).toBe('A\n\nB');
    expect(pageText([])).toBe('');
  });
  it('joins pages with or without separators', () => {
    const pages = [{ n: 1, text: 'one' }, { n: 2, text: '' }, { n: 3, text: 'three' }];
    expect(joinPages(pages, false)).toBe('one\n\nthree');
    expect(joinPages(pages, true)).toBe('--- Page 1 ---\none\n\n--- Page 2 ---\n\n--- Page 3 ---\nthree');
  });
});

describe('headings and HTML', () => {
  it('body size is the size with the most text', () => {
    expect(bodySize([{ text: 'Big', lines: [], size: 24 }, { text: 'long body text here', lines: [], size: 12 }])).toBe(12);
    expect(bodySize([])).toBe(0);
  });
  it('heading levels from size ratios', () => {
    expect(headingLevel(24, 12, 'Title')).toBe(1);
    expect(headingLevel(16, 12, 'Sub')).toBe(2);
    expect(headingLevel(14, 12, 'Minor')).toBe(3);
    expect(headingLevel(12.5, 12, 'Body')).toBe(0);
    expect(headingLevel(24, 0, 'x')).toBe(0);
    expect(headingLevel(24, 12, 'x'.repeat(200))).toBe(0);
  });
  it('builds escaped sections per page', () => {
    const html = toHtml([{ n: 1, blocks: [{ text: 'Big <Title>', lines: [], size: 24 }, { text: 'a & b body text', lines: [], size: 12 }] }]);
    expect(html).toBe('<section aria-label="Page 1">\n<h1>Big &lt;Title&gt;</h1>\n<p>a &amp; b body text</p>\n</section>');
    const two = [{ n: 1, blocks: [{ text: 'Big', lines: [], size: 24 }, { text: 'body', lines: [], size: 12 }] }];
    expect(toHtml(two, false)).not.toContain('<h1>');
    expect(toHtml(two, true, 1)).toContain('<h2>Big</h2>');
  });
  it('wraps a document with an escaped title', () => {
    const d = htmlDocument('a<b', '<p>x</p>');
    expect(d).toContain('<title>a&lt;b</title>');
    expect(d).toContain('<p>x</p>');
  });
});
