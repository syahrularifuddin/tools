import { describe, it, expect } from 'vitest';
import { headings, githubSlug, plainHeading, toc, insertToc, type TocOpts } from './logic';
import { fencedMask } from './fence';

const o: TocOpts = { min: 1, max: 6, marker: '-', indent: 2 };

describe('githubSlug (matches GitHub anchors)', () => {
  it.each([
    ['Hello World', 'hello-world'],
    ['What’s new in v2.0?', 'whats-new-in-v20'],
    ['C++ & C#', 'c--c'],
    ['snake_case and kebab-case', 'snake_case-and-kebab-case'],
    ['Ünïcödé Überschrift', 'ünïcödé-überschrift'],
    ['日本語の見出し', '日本語の見出し'],
    ['🚀 Launch', '-launch'],
    ['a  b', 'a--b'],
  ])('%s -> %s', (text, slug) => expect(githubSlug(text)).toBe(slug));
});

describe('plainHeading', () => {
  it('strips inline markup', () => {
    expect(plainHeading('**Bold** _it_ `code` [link](http://x) ![img](a.png) <em>tag</em> ~~s~~')).toBe('Bold it code link img tag s');
    expect(plainHeading('my_snake_case')).toBe('my_snake_case');
    expect(plainHeading('1\\. Escaped')).toBe('1. Escaped');
  });
});

describe('headings', () => {
  it('finds ATX and setext headings, skipping fenced code', () => {
    const md = 'Title\n=====\n\n## Setup ##\n\n```sh\n# not a heading\n```\n\nSub\n---\n\n#nospace\n####### seven\n    # indented code';
    expect(headings(md).map((h) => [h.level, h.text, h.slug, h.line])).toEqual([
      [1, 'Title', 'title', 1],
      [2, 'Setup', 'setup', 4],
      [2, 'Sub', 'sub', 10],
    ]);
  });
  it('does not treat a list item or a thematic break as setext text', () => {
    expect(headings('- item\n---')).toEqual([]);
    expect(headings('\n---\n')).toEqual([]);
  });
  it('dedupes like GitHub', () => {
    expect(headings('# A\n## Hello World\n## Hello World\n## Hello World-1').map((h) => h.slug))
      .toEqual(['a', 'hello-world', 'hello-world-1', 'hello-world-1-1']);
  });
  it('keeps C# and handles tilde fences', () => {
    expect(headings('~~~\n# no\n~~~\n# C#').map((h) => h.text)).toEqual(['C#']);
  });
});

describe('fencedMask', () => {
  it('needs a matching or longer fence to close', () => {
    expect(fencedMask(['````', '```', '````', 'x'])).toEqual([true, true, true, false]);
    expect(fencedMask(['``` inline ` tick', 'x'])).toEqual([false, false]);
  });
});

describe('toc', () => {
  const list = headings('# Doc\n## Install\n### macOS\n## Use [it](x)\n#### Deep');
  it('nests by level relative to the top included level', () => {
    expect(toc(list, { ...o, min: 2, max: 3 })).toBe('- [Install](#install)\n  - [macOS](#macos)\n- [Use it](#use-it)');
  });
  it('uses ordered markers with at least 3-space nesting', () => {
    expect(toc(list, { ...o, min: 2, max: 3, marker: '1.' })).toBe('1. [Install](#install)\n   1. [macOS](#macos)\n1. [Use it](#use-it)');
  });
  it('honours 4-space indent and returns empty when nothing matches', () => {
    expect(toc(list, { ...o, min: 1, max: 2, indent: 4 })).toBe('- [Doc](#doc)\n    - [Install](#install)\n    - [Use it](#use-it)');
    expect(toc(list, { ...o, min: 5, max: 6 })).toBe('');
    expect(toc([], o)).toBe('');
  });
  it('escapes brackets in text', () => {
    expect(toc(headings('# Array [x]'), o)).toBe('- [Array \\[x\\]](#array-x)');
  });
});

describe('insertToc', () => {
  it('replaces an existing block', () => {
    expect(insertToc('a\n<!-- toc -->\nold\n<!-- tocstop -->\nb', 'NEW')).toBe('a\n<!-- toc -->\n\nNEW\n\n<!-- tocstop -->\nb');
  });
  it('fills a lone marker', () => {
    expect(insertToc('x\n<!-- TOC -->\ny', 'T')).toBe('x\n<!-- toc -->\n\nT\n\n<!-- tocstop -->\ny');
  });
  it('goes after the first H1 (ATX or setext), else at the top', () => {
    expect(insertToc('# Doc\n\nText', 'T')).toBe('# Doc\n\n<!-- toc -->\n\nT\n\n<!-- tocstop -->\n\nText');
    expect(insertToc('Doc\n===\nText', 'T')).toBe('Doc\n===\n\n<!-- toc -->\n\nT\n\n<!-- tocstop -->\n\nText');
    expect(insertToc('## Only h2', 'T')).toBe('<!-- toc -->\n\nT\n\n<!-- tocstop -->\n\n## Only h2');
  });
  it('is stable when run again', () => {
    const once = insertToc('# Doc\n\n## A', '- [A](#a)');
    expect(insertToc(once, '- [A](#a)')).toBe(once);
  });
});
