import { describe, it, expect } from 'vitest';
import { extractLinks, dedupe, trimBare } from './logic';

const brief = (md: string) => extractLinks(md).map((f) => [f.kind, f.text, f.url, f.line]);

describe('extractLinks', () => {
  it('finds inline links and images with titles', () => {
    expect(brief('See [Docs](https://example.com/docs "Docs") and ![Logo](logo.png)')).toEqual([
      ['image', 'Logo', 'logo.png', 1],
      ['link', 'Docs', 'https://example.com/docs', 1],
    ]);
  });
  it('handles a linked image and URLs with parentheses or angle brackets', () => {
    expect(brief('[![Badge](b.svg)](https://ci.example)')).toEqual([['image', 'Badge', 'b.svg', 1], ['link', 'Badge', 'https://ci.example', 1]]);
    expect(brief('[Wiki](https://en.wikipedia.org/wiki/Foo_(bar))')[0][2]).toBe('https://en.wikipedia.org/wiki/Foo_(bar)');
    expect(brief('[Space](<my file.md>)')[0][2]).toBe('my file.md');
  });
  it('resolves reference links and lists definitions', () => {
    const md = 'Read [the guide][g] and [Home][].\n\n[g]: https://example.com/guide "Guide"\n[home]: <https://example.com>';
    expect(brief(md)).toEqual([
      ['link', 'the guide', 'https://example.com/guide', 1],
      ['link', 'Home', 'https://example.com', 1],
      ['reference', 'g', 'https://example.com/guide', 3],
      ['reference', 'home', 'https://example.com', 4],
    ]);
  });
  it('finds autolinks, emails and bare URLs, trimming trailing punctuation', () => {
    expect(brief('<https://a.example> <me@example.com> visit https://b.example/x. or (www.c.example)')).toEqual([
      ['autolink', '', 'https://a.example', 1],
      ['autolink', '', 'mailto:me@example.com', 1],
      ['bare', '', 'https://b.example/x', 1],
      ['bare', '', 'www.c.example', 1],
    ]);
  });
  it('finds HTML links and images', () => {
    expect(brief('<a href="https://x.example"><b>X</b></a> <img alt="" src=\'pic.jpg\'>')).toEqual([
      ['image', '', 'pic.jpg', 1],
      ['link', 'X', 'https://x.example', 1],
    ]);
  });
  it('skips fenced code and inline code', () => {
    expect(brief('```\n[no](https://no.example)\n```\n`https://nope.example` [yes](y.md)')).toEqual([['link', 'yes', 'y.md', 4]]);
  });
  it('does not count a link URL again as a bare URL', () => {
    expect(brief('[x](https://example.com)')).toHaveLength(1);
  });
  it('returns nothing for empty or plain text', () => {
    expect(extractLinks('')).toEqual([]);
    expect(extractLinks('no links [here] at all')).toEqual([]);
  });
});

describe('helpers', () => {
  it('trims bare URLs like GFM', () => {
    expect(trimBare('https://x.example/a).')).toBe('https://x.example/a');
    expect(trimBare('https://x.example/a_(b)')).toBe('https://x.example/a_(b)');
  });
  it('dedupes by URL, keeping the first', () => {
    const list = extractLinks('[a](u) [b](u) [c](v)');
    expect(dedupe(list).map((f) => f.text)).toEqual(['a', 'c']);
  });
});
