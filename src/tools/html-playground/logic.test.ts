import { describe, it, expect } from 'vitest';
import { sanitizeCss, cleanAttr, countRules, removedSummary, stripHandlers, SAMPLE_CSS, SAMPLE_HTML } from './logic';

describe('sanitizeCss', () => {
  it('keeps safe CSS unchanged', () => {
    expect(sanitizeCss(SAMPLE_CSS)).toEqual({ css: SAMPLE_CSS, blocked: 0 });
    const d = 'a { background: url("data:image/png;base64,AAAA") }';
    expect(sanitizeCss(d)).toEqual({ css: d, blocked: 0 });
    expect(sanitizeCss('p::before { content: "\\201C" }').css).toBe('p::before { content: "\\201C" }');
  });
  it('removes @import and remote url()', () => {
    const r = sanitizeCss('@import url(x.css);\n@import "y.css" screen;\nb { background: url(https://example.com/a.png) red }');
    expect(r.blocked).toBe(3);
    expect(r.css).not.toMatch(/@import|url\(/);
  });
  it('catches quoted, upper-case, unclosed and escaped forms', () => {
    for (const bad of ["a{background:URL('//example.com/x')}", 'a{background:url( "http://example.com" )}', 'a{background:url(http://example.com',
      'a{background:\\75 rl(http://example.com/x)}', 'a{background:u\\rl(http://example.com/x)}', 'a{background-image:image-set("http://example.com/a.png" 1x)}',
      '@font-face{font-family:x;src:src("http://example.com/f.woff")}', '@\\69mport "x.css";']) {
      const r = sanitizeCss(bad);
      expect(r.blocked, bad).toBeGreaterThan(0);
      expect(r.css, bad).not.toMatch(/\burl\(|image-set\(|@import/i);
    }
  });
});

describe('countRules', () => {
  it('counts blocks, ignoring braces in comments and strings', () => {
    expect(countRules('a{} b{c:d} @media (x){ e{} }')).toBe(4);
    expect(countRules('/* { */ a { content: "{" }')).toBe(1);
    expect(countRules('')).toBe(0);
  });
});

describe('removedSummary', () => {
  it('describes what was removed', () => {
    expect(removedSummary({ elements: [], attributes: [] }, 0)).toBeNull();
    expect(removedSummary({ elements: ['script'], attributes: ['onclick'] }, 0)).toBe('Removed 1 element (script) and 1 attribute (onclick).');
    expect(removedSummary({ elements: ['script', 'script'], attributes: [] }, 2)).toBe('Removed 2 elements (script) and 2 external CSS references.');
    expect(removedSummary({ elements: [], attributes: ['href', 'src', 'onload'] }, 1)).toBe('Removed 3 attributes (href, src, onload) and 1 external CSS reference.');
  });
});

describe('stripHandlers', () => {
  it('removes event handler attributes in every quoting style', () => {
    const r = stripHandlers('<p onclick="a()" class="x">T</p><img src=x onerror=alert(1)><svg/onload=\'y\'></svg><b>onclick=still text</b>');
    expect(r.removed).toEqual(['onclick', 'onerror', 'onload']);
    expect(r.html).toBe('<p  class="x">T</p><img src=x ><svg/></svg><b>onclick=still text</b>');
  });
  it('leaves clean markup alone', () => {
    expect(stripHandlers(SAMPLE_HTML)).toEqual({ html: SAMPLE_HTML, removed: [] });
  });
});

describe('cleanAttr', () => {
  it('drops SVG presentation attributes with remote url() and neuters style', () => {
    expect(cleanAttr('fill', 'url(https://example.com/x.svg#p)').value).toBeNull();
    expect(cleanAttr('mask', '\\75 rl(https://example.com/m)').value).toBeNull();
    expect(cleanAttr('style', 'background:url(https://example.com/a.png)').value).toMatch(/blocked\(/);
    expect(cleanAttr('fill', 'url(#grad)').value).toBe('url(#grad)');
    expect(cleanAttr('fill', 'url(#a) url(https://example.com/b)').value).toBeNull();
    expect(cleanAttr('fill', 'red')).toEqual({ value: 'red', blocked: 0 });
    expect(cleanAttr('fill', 'url(data:image/svg+xml,x)').value).toBe('url(data:image/svg+xml,x)');
  });
});
