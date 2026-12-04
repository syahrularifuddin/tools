import { describe, expect, it } from 'vitest';
import { formatHtml, minifyHtml, parseHtml } from './logic';

const parsed = (h: string) => { const r = parseHtml(h); if ('problem' in r) throw new Error(r.problem.message); return r; };
const fmt = (h: string, comments = true, indent = '  ') => formatHtml(parsed(h).nodes, { indent, comments });
const mini = (h: string, comments = false) => minifyHtml(parsed(h).nodes, { comments });

const SAMPLE = '<!doctype html><html><head><title>Sample</title></head><body><h1>Hello</h1><p>A <strong>small</strong> page with a <a href="https://example.com">link</a>.</p><ul><li>One</li><li>Two</li></ul></body></html>';

describe('formatHtml', () => {
  it('indents blocks and keeps inline content on one line (known answer)', () => {
    expect(fmt(SAMPLE)).toBe(`<!doctype html>
<html>
  <head>
    <title>Sample</title>
  </head>
  <body>
    <h1>Hello</h1>
    <p>A <strong>small</strong> page with a <a href="https://example.com">link</a>.</p>
    <ul>
      <li>One</li>
      <li>Two</li>
    </ul>
  </body>
</html>
`);
  });
  it('keeps pre, textarea and script verbatim and formats style with the CSS formatter', () => {
    expect(fmt('<div><pre>  a\n   b</pre><textarea>  x  </textarea><script>if (a<b) {\n  go()\n}</script><style>.a{color:red}</style></div>')).toBe(
      '<div>\n  <pre>  a\n   b</pre>\n  <textarea>  x  </textarea>\n  <script>if (a<b) {\n  go()\n}</script>\n  <style>\n    .a {\n      color: red;\n    }\n  </style>\n</div>\n');
  });
  it('handles optional end tags, void elements, attributes and comments', () => {
    expect(fmt('<ul><li>One<li>Two</ul><p>Para<div>Block</div><img src=a.png alt="x y"><br/><input disabled>', true)).toBe(
      '<ul>\n  <li>One\n  <li>Two\n</ul>\n<p>Para\n<div>Block</div>\n<img src=a.png alt="x y"><br /><input disabled>\n');
    expect(fmt('<div><!-- note --><p>x</p></div>', false)).toBe('<div>\n  <p>x</p>\n</div>\n');
    expect(fmt('<div><!-- note --><p>x</p></div>', true)).toBe('<div>\n  <!-- note -->\n  <p>x</p>\n</div>\n');
  });
  it('mixed block and inline children are grouped into lines', () => {
    expect(fmt('<div>Intro <b>bold</b>\n\n text<p>Para</p>tail</div>', true, '\t')).toBe('<div>\n\tIntro <b>bold</b> text\n\t<p>Para</p>\n\ttail\n</div>\n');
  });
  it('keeps Unicode, entities and unknown custom elements', () => {
    expect(fmt('<p>Selamat&nbsp;pagi ☀ <my-chip>x</my-chip></p>')).toBe('<p>Selamat&nbsp;pagi ☀ <my-chip>x</my-chip></p>\n');
  });
});

describe('minifyHtml', () => {
  it('removes whitespace between blocks but keeps spaces between inline elements', () => {
    expect(mini('<ul>\n  <li> One </li>\n  <li>Two</li>\n</ul>\n<p>A <b>b</b> <i>c</i>\n  d</p>')).toBe('<ul><li>One</li><li>Two</li></ul><p>A <b>b</b> <i>c</i> d</p>');
  });
  it('round-trips the formatted sample', () => expect(mini(fmt(SAMPLE))).toBe(mini(SAMPLE)));
  it('drops comments but keeps conditional comments; keeps pre/script; minifies style', () => {
    expect(mini('<div><!-- x --><!--[if IE]><p>IE</p><![endif]--><pre> a  b </pre><script> let  a = 1; </script><style> .a { color : red } </style></div>')).toBe(
      '<div><!--[if IE]><p>IE</p><![endif]--><pre> a  b </pre><script> let  a = 1; </script><style>.a{color:red}</style></div>');
    expect(mini('<p>a<!-- c -->b</p>', true)).toBe('<p>a<!-- c -->b</p>');
  });
  it('keeps attribute values and self-closing syntax', () => expect(mini('<img  alt="a  b"   src=x.png />')).toBe('<img alt="a  b" src=x.png/>'));
});

describe('parse problems and warnings', () => {
  it('reports unclosed markup with a position', () => {
    for (const [h, m, line, col] of [
      ['<div>\n<!-- x', /Unclosed comment/, 2, 1],
      ['<p class="a>x</p>', /Unclosed quote in attribute "class" of <p>/, 1, 10],
      ['<div\n  id=x', /Unclosed start tag <div/, 1, 1],
    ] as const) {
      const r = parseHtml(h);
      expect('problem' in r && r.problem).toMatchObject({ line, col });
      expect('problem' in r && r.problem.message).toMatch(m);
    }
  });
  it('warns about stray and unclosed tags but still formats', () => {
    const r = parsed('<div><span>a</div></b>');
    expect(r.warnings).toEqual(['<span> at line 1, column 6 is not closed before </div>.', '</b> at line 1, column 19 has no matching open <b> and was kept as written.']);
    expect(parsed('<p>a<li>b').warnings).toEqual([]);
  });
  it('treats a lone < as text and handles empty input', () => {
    expect(fmt('<p>1 < 2</p>')).toBe('<p>1 < 2</p>\n');
    expect(fmt('')).toBe('\n');
  });
  it('rejects absurd nesting', () => {
    const r = parseHtml('<div>'.repeat(1200));
    expect('problem' in r && r.problem.message).toMatch(/nested too deeply/);
  });
});
