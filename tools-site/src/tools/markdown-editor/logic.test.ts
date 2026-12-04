import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { demoteHeadings, textStats, firstHeading, fileStem } from './logic';
import { applyAction, type Sel } from './actions';
import { htmlDocument, escapeHtml } from './document';

const sel = (text: string, start = 0, end = start): Sel => ({ text, start, end });

describe('textStats', () => {
  it('counts words, graphemes and reading time', () => {
    expect(textStats('# Hello **world**')).toEqual({ words: 2, chars: 17, minutes: 1 });
    expect(textStats('')).toEqual({ words: 0, chars: 0, minutes: 0 });
    expect(textStats('👍🏽 ok').chars).toBe(4);
  });
  it('does not count link targets as words', () => {
    expect(textStats('[Docs](https://example.com/a/b/c)').words).toBe(1);
  });
  it('reading time at 230 wpm', () => {
    expect(textStats('word '.repeat(460)).minutes).toBe(2);
  });
});

describe('applyAction', () => {
  it('wraps a selection in bold and selects the inner text', () => {
    expect(applyAction(sel('a word b', 2, 6), 'bold')).toEqual({ text: 'a **word** b', start: 4, end: 8 });
  });
  it('toggles bold off when already wrapped (outside or inside the selection)', () => {
    expect(applyAction(sel('a **word** b', 4, 8), 'bold')).toEqual({ text: 'a word b', start: 2, end: 6 });
    expect(applyAction(sel('a **word** b', 2, 10), 'bold')).toEqual({ text: 'a word b', start: 2, end: 6 });
  });
  it('inserts a placeholder with no selection', () => {
    const r = applyAction(sel('x ', 2), 'italic');
    expect(r.text).toBe('x _italic text_');
    expect(r.text.slice(r.start, r.end)).toBe('italic text');
  });
  it('makes links and selects the url placeholder', () => {
    const r = applyAction(sel('see docs', 4, 8), 'link');
    expect(r.text).toBe('see [docs](url)');
    expect(r.text.slice(r.start, r.end)).toBe('url');
    const u = applyAction(sel('https://example.com', 0, 19), 'link');
    expect(u.text).toBe('[link text](https://example.com)');
    expect(u.text.slice(u.start, u.end)).toBe('link text');
  });
  it('prefixes every touched line and toggles off', () => {
    const r = applyAction(sel('one\ntwo\nthree', 1, 5), 'bullet');
    expect(r.text).toBe('- one\n- two\nthree');
    expect(applyAction(r, 'bullet').text).toBe('one\ntwo\nthree');
    expect(applyAction(sel('a\nb', 0, 3), 'numbered').text).toBe('1. a\n2. b');
    expect(applyAction(sel('# Title', 3), 'heading').text).toBe('## Title');
    expect(applyAction(sel('## Title', 3), 'heading').text).toBe('Title');
    expect(applyAction(sel('quote me', 0), 'quote').text).toBe('> quote me');
  });
  it('ignores the line after a trailing newline in the selection', () => {
    expect(applyAction(sel('a\nb', 0, 2), 'quote').text).toBe('> a\nb');
  });
  it('wraps lines in a fenced code block', () => {
    expect(applyAction(sel('x\nlet a = 1;\ny', 3), 'codeblock').text).toBe('x\n```\nlet a = 1;\n```\ny');
    const r = applyAction(sel(''), 'codeblock');
    expect(r.text).toBe('```\ncode\n```');
    expect(r.text.slice(r.start, r.end)).toBe('code');
  });
});

describe('headings and files', () => {
  it('finds the first heading without markup', () => {
    expect(firstHeading('intro\n## My **Notes** ##\n# Later')).toBe('My Notes');
    expect(firstHeading('no heading')).toBe('');
  });
  it('makes a file stem', () => {
    expect(fileStem('# Café notes: 2026!')).toBe('café-notes-2026');
    expect(fileStem('plain')).toBe('document');
  });
  it('escapes the title in the HTML document', () => {
    const doc = htmlDocument('<p>x</p>', 'A <b> & "c"');
    expect(doc).toContain('<title>A &lt;b&gt; &amp; &quot;c&quot;</title>');
    expect(doc).toContain('<body>\n<p>x</p>\n</body>');
    expect(escapeHtml("'")).toBe('&#39;');
  });
});

describe('demoteHeadings', () => {
  it('shifts heading levels down by one, capped at h6', () => {
    expect(demoteHeadings('<h1 id="a">A</h1><h2>B</h2><h6>C</h6><hr>')).toBe('<h2 id="a">A</h2><h3>B</h3><h6>C</h6><hr>');
  });
});

describe('marked (GFM) output used by render.ts', () => {
  it('renders tables, strikethrough and task lists', () => {
    const html = marked.parse('| a | b |\n|---|---|\n| 1 | 2 |\n\n~~gone~~\n\n- [x] done', { gfm: true, async: false });
    expect(html).toContain('<table>');
    expect(html).toContain('<del>gone</del>');
    expect(html).toContain('type="checkbox"');
  });
});
