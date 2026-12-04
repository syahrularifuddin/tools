import { describe, expect, it } from 'vitest';
import { formatCss, minifyCss, parseCss, splitSelectors } from './logic';

const nodes = (css: string) => { const r = parseCss(css); if ('problem' in r) throw new Error(r.problem.message); return r.nodes; };
const fmt = (css: string, ind = '  ') => formatCss(nodes(css), ind);
const mini = (css: string) => minifyCss(nodes(css));
const problem = (css: string) => { const r = parseCss(css); if (!('problem' in r)) throw new Error('expected a problem'); return `${r.problem.line}:${r.problem.col} ${r.problem.message}`; };

describe('formatCss', () => {
  it('formats rules (known answer)', () => {
    expect(fmt('.card{color:#333;padding:12px 16px}.card:hover{color:#000}')).toBe('.card {\n  color: #333;\n  padding: 12px 16px;\n}\n\n.card:hover {\n  color: #000;\n}\n');
  });
  it('puts each selector on its own line but not commas inside :is() or strings', () => {
    expect(fmt('h1,h2 , a:is(.x,.y),[data-a="1,2"]{margin:0}')).toBe('h1,\nh2,\na:is(.x,.y),\n[data-a="1,2"] {\n  margin: 0;\n}\n');
  });
  it('indents @media, nesting, comments and at-rule statements', () => {
    expect(fmt('@charset "UTF-8";/* main */@media (min-width:600px){.a{color:red;&:hover{color:blue}}}', '\t')).toBe(
      '@charset "UTF-8";\n\n/* main */\n@media (min-width:600px) {\n\t.a {\n\t\tcolor: red;\n\n\t\t&:hover {\n\t\t\tcolor: blue;\n\t\t}\n\t}\n}\n');
  });
  it('keeps strings, url() data and custom properties intact', () => {
    expect(fmt('a{content:"a   ;  {b}";background:url(data:image/png;base64,AA==);--gap:  4px  8px}')).toBe(
      'a {\n  content: "a   ;  {b}";\n  background: url(data:image/png;base64,AA==);\n  --gap: 4px 8px;\n}\n');
  });
  it('handles empty rules, Unicode and empty input', () => {
    expect(fmt('.x{}')).toBe('.x {}\n');
    expect(fmt('.☀::after{content:"☀"}')).toBe('.☀::after {\n  content: "☀";\n}\n');
    expect(fmt('  ')).toBe('\n');
  });
});

describe('minifyCss', () => {
  it('minifies (known answer)', () => {
    expect(mini('.card {\n  color: #333;\n  padding: 12px 16px;\n}\n\n.card:hover {\n  color: #000;\n}\n')).toBe('.card{color:#333;padding:12px 16px}.card:hover{color:#000}');
  });
  it('is safe with descendant combinators, calc() and media queries', () => {
    expect(mini('ul  li > a ,  p ~ span + b { width : calc( 100% - 2 * 8px ) ; color : red ! important ; }')).toBe('ul li>a,p~span+b{width:calc(100% - 2 * 8px);color:red!important}');
    expect(mini('@media screen and (min-width: 600px) , print { a:hover { margin : 0 auto } }')).toBe('@media screen and (min-width:600px),print{a:hover{margin:0 auto}}');
    expect(mini('a :hover{x:1}')).toBe('a :hover{x:1}');
    expect(mini('a{font-family: "Open  Sans" , Arial , sans-serif}')).toBe('a{font-family:"Open  Sans",Arial,sans-serif}');
  });
  it('drops comments but keeps /*! licence */ ones', () => {
    expect(mini('/*! keep */\n/* drop */a{/* x */color:red/* y */}')).toBe('/*! keep */a{color:red}');
  });
  it('keeps escapes and url()', () => {
    expect(mini('.a\\:b { background : url( "x y.png" ) }')).toBe('.a\\:b{background:url( "x y.png" )}');
    expect(mini('.a{background:url(  img.png  )}')).toBe('.a{background:url(img.png)}');
  });
  it('round-trips: minify(format(x)) equals minify(x)', () => {
    const css = '@import url("a.css");.a,.b{color:red;margin:0 auto}@media (max-width:1px){.c{d:e}}';
    expect(mini(fmt(css))).toBe(mini(css));
  });
});

describe('problems', () => {
  it('reports unbalanced braces, strings and comments with positions', () => {
    expect(problem('a{color:red')).toBe("1:2 Missing '}' for the block opened here");
    expect(problem('a{}\n}')).toBe("2:1 Unexpected '}' with no matching '{'");
    expect(problem('a{content:"x}')).toBe('1:11 Unclosed string');
    expect(problem('a{}/* x')).toBe('1:4 Unclosed comment: missing */');
    expect(problem('a{content:"x\n"}')).toMatch(/^1:11 Unclosed string: a line break/);
  });
  it('splits selectors', () => expect(splitSelectors('a, b:not(.c, .d) ,e')).toEqual(['a', 'b:not(.c, .d)', 'e']));
  it('rejects absurd nesting', () => expect(problem('a{'.repeat(600))).toMatch(/nested too deeply/));
});
