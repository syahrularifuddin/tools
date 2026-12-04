import { describe, it, expect } from 'vitest';
import { htmlToMarkdown, type Opts } from './logic';

const o: Opts = { heading: 'atx', bullet: '-', code: 'fenced', em: '_', strong: '**' };

describe('htmlToMarkdown', () => {
  it('converts the sample page', async () => {
    const html = '<!doctype html><html><head><title>Sample</title></head><body><h1>Hello</h1><p>A <strong>small</strong> page with a <a href="https://example.com">link</a>.</p><ul><li>One</li><li>Two</li></ul></body></html>';
    expect(await htmlToMarkdown(html, o)).toBe('# Hello\n\nA **small** page with a [link](https://example.com).\n\n- One\n- Two');
  });
  it('honours the style options', async () => {
    const opts: Opts = { heading: 'setext', bullet: '*', code: 'indented', em: '*', strong: '__' };
    const md = await htmlToMarkdown('<h2>Sub</h2><p><em>a</em> <b>b</b></p><ul><li>x</li></ul><pre><code>let a;</code></pre>', opts);
    expect(md).toBe('Sub\n---\n\n*a* __b__\n\n* x\n\n    let a;');
  });
  it('numbers ordered lists from start', async () => {
    expect(await htmlToMarkdown('<ol start="3"><li>c</li><li>d</li></ol>', o)).toBe('3. c\n4. d');
  });
  it('nests lists with indentation', async () => {
    expect(await htmlToMarkdown('<ul><li>a<ul><li>b</li></ul></li></ul>', o)).toBe('- a\n  - b');
  });
  it('fences code blocks with the language class', async () => {
    expect(await htmlToMarkdown('<pre><code class="language-js">x = 1</code></pre>', o)).toBe('```js\nx = 1\n```');
  });
  it('makes GFM tables and escapes pipes', async () => {
    const html = '<table><thead><tr><th>Name</th><th>Note</th></tr></thead><tbody><tr><td>A</td><td>x | y</td></tr>\n<tr><td>B</td><td></td></tr></tbody></table>';
    expect(await htmlToMarkdown(html, o)).toBe('| Name | Note |\n| --- | --- |\n| A | x \\| y |\n| B |  |');
  });
  it('treats the first row as the header when there is no thead', async () => {
    expect(await htmlToMarkdown('<table><tr><td>1</td></tr><tr><td>2</td></tr></table>', o)).toBe('| 1 |\n| --- |\n| 2 |');
  });
  it('turns del/s into strikethrough and drops scripts and styles', async () => {
    expect(await htmlToMarkdown('<p><del>old</del> <s>gone</s> new</p><script>alert(1)</script><style>p{}</style>', o)).toBe('~~old~~ ~~gone~~ new');
  });
  it('escapes Markdown characters in text', async () => {
    expect(await htmlToMarkdown('<p>1. not a list *star*</p>', o)).toBe('1\\. not a list \\*star\\*');
  });
  it('returns empty for empty or text-free input', async () => {
    expect(await htmlToMarkdown('', o)).toBe('');
    expect(await htmlToMarkdown('<div>  </div>', o)).toBe('');
  });
  it('keeps plain text', async () => {
    expect(await htmlToMarkdown('just text', o)).toBe('just text');
  });
});
