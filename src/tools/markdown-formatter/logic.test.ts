import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { formatMarkdown, type FmtOpts } from './logic';

const o: FmtOpts = { bullet: '-', ordered: 'sequential', em: '_', strong: '**', fence: '```' };
const f = (md: string, opts: Partial<FmtOpts> = {}) => formatMarkdown(md, { ...o, ...opts });
const html = (md: string) => (marked.parse(md, { gfm: true, async: false }) as string).replace(/\s+/g, ' ').replace(/> </g, '><').trim();

describe('headings', () => {
  it('normalises ATX headings', () => {
    expect(f('#   Title   ##\n##Sub\n   ### Deep #')).toBe('# Title\n\n## Sub\n\n### Deep\n');
  });
  it('keeps a single # hashtag line and C#', () => {
    expect(f('#hashtag\n\n## Learn C#')).toBe('#hashtag\n\n## Learn C#\n');
  });
  it('turns single-line setext headings into ATX', () => {
    expect(f('Title\n=====\nSub\n---\ntext')).toBe('# Title\n\n## Sub\n\ntext\n');
  });
  it('leaves a multi-line setext heading as written', () => {
    expect(f('line one\nline two\n===')).toBe('line one\nline two\n===\n');
  });
});

describe('lists', () => {
  it('normalises bullet markers and spacing', () => {
    expect(f('*   one\n+ two\n  * nested', { bullet: '*' })).toBe('* one\n* two\n  * nested\n');
    expect(f('* a\n* b')).toBe('- a\n- b\n');
  });
  it('renumbers ordered lists, keeping the start number', () => {
    expect(f('1. a\n1. b\n5) c')).toBe('1. a\n2. b\n3. c\n');
    expect(f('3. a\n9. b')).toBe('3. a\n4. b\n');
    expect(f('1. a\n2. b\n3. c', { ordered: 'ones' })).toBe('1. a\n1. b\n1. c\n');
  });
  it('numbers nested lists separately and restarts after a bullet item', () => {
    expect(f('- x\n  1. a\n  1. b\n- y\n  1. c')).toBe('- x\n  1. a\n  2. b\n- y\n  1. c\n');
  });
  it('adds a blank line between a paragraph and a list', () => {
    expect(f('Intro:\n- a')).toBe('Intro:\n\n- a\n');
  });
  it('does not turn "2." inside a paragraph into a list', () => {
    expect(f('Version\n2. is out')).toBe('Version\n2. is out\n');
  });
  it('keeps lazy continuation lines in the item', () => {
    expect(f('- item\ncontinued')).toBe('- item\ncontinued\n');
  });
  it('does not treat indented list content as code', () => {
    expect(f('- a\n\n    still a')).toBe('- a\n\n    still a\n');
  });
});

describe('emphasis', () => {
  it('converts strong and emphasis delimiters', () => {
    expect(f('__bold__ and *it* and _it2_')).toBe('**bold** and _it_ and _it2_\n');
    expect(f('**bold** _it_', { strong: '__', em: '*' })).toBe('__bold__ *it*\n');
  });
  it('leaves snake_case, intraword stars, code, URLs and escapes alone', () => {
    const src = 'my_var_name a*b*c `*code*` [x](https://e.com/_a_) https://e.com/*x* \\*lit\\*';
    expect(f(src)).toBe(`${src}\n`);
  });
  it('does not touch list markers or thematic breaks', () => {
    expect(f('* a *b*', { bullet: '*' })).toBe('* a _b_\n');
    expect(f('para\n\n***\n\nnext')).toBe('para\n\n---\n\nnext\n');
  });
});

describe('code, HTML and front matter', () => {
  it('keeps fenced code untouched and normalises the fence', () => {
    expect(f('text\n~~~ js\n*  x  *  \n\n\n__y__\n~~~\nafter')).toBe('text\n\n```js\n*  x  *  \n\n\n__y__\n```\n\nafter\n');
    expect(f('```\ncode\n```', { fence: '~~~' })).toBe('~~~\ncode\n~~~\n');
  });
  it('makes the fence longer than any run inside', () => {
    expect(f('~~~~\n```\ninner\n```\n~~~~')).toBe('````\n```\ninner\n```\n````\n');
  });
  it('keeps backtick info strings on tilde fences', () => {
    expect(f('~~~ a`b\nx\n~~~')).toBe('~~~a`b\nx\n~~~\n');
  });
  it('keeps indented code byte for byte', () => {
    expect(f('para\n\n    *keep*  \n    __this__')).toBe('para\n\n    *keep*  \n    __this__\n');
  });
  it('keeps HTML blocks and front matter as written', () => {
    expect(f('---\ntitle: x  \n---\n# H')).toBe('---\ntitle: x  \n---\n\n# H\n');
    expect(f('<div>\n  *raw*  \n</div>\n\n*md*')).toBe('<div>\n  *raw*  \n</div>\n\n_md_\n');
  });
});

describe('whitespace', () => {
  it('trims trailing spaces, collapses blank lines, ends with one newline', () => {
    expect(f('\n\na  \n\n\n\nb\t\n\n')).toBe('a\n\nb\n');
  });
  it('writes hard breaks as backslashes, but only inside a paragraph', () => {
    expect(f('one  \ntwo  \n# Head')).toBe('one\\\ntwo\n\n# Head\n');
    expect(f('> a  \n> b')).toBe('> a\\\n> b\n');
  });
  it('handles empty input and CRLF', () => {
    expect(f('')).toBe('');
    expect(f('   \n\n')).toBe('');
    expect(f('# A\r\ntext\r\n')).toBe('# A\n\ntext\n');
  });
});

const SAMPLE = `Project
=======
Intro with __strong__ and *em* text.
Second line of the paragraph.
## Install ##
1. Download
1. Run   \`npm i\`
3. Done
* first
* second
    with continuation
***
\`\`\`sh
npm   run  build
\`\`\`
> quote with *em*
| a | b |
|---|---|
| 1 | 2 |
`;

describe('idempotence and meaning', () => {
  it('formatting twice equals formatting once', () => {
    for (const opts of [o, { ...o, bullet: '*', em: '*', strong: '__', fence: '~~~', ordered: 'ones' } as FmtOpts]) {
      const once = formatMarkdown(SAMPLE, opts);
      expect(formatMarkdown(once, opts)).toBe(once);
    }
  });
  it('renders to the same HTML as the original', () => {
    expect(html(f(SAMPLE))).toBe(html(SAMPLE.replace('3. Done', '3. Done')));
  });
});
