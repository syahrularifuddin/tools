import { describe, expect, it } from 'vitest';
import { parse, serialize, parseSvg, inspect, optimize, roundNumbers, intrinsicSize, lengthPx, withSize, pngSize } from './logic';

const SAMPLE = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><!-- comment --><rect width="120" height="80" fill="#2563eb"/><circle cx="60" cy="40" r="24" fill="#ffffff"/></svg>';
const svgOf = (s: string) => { const p = parseSvg(s); if ('error' in p) throw new Error(p.error); return p.svg; };
const opt = (s: string, precision = 2, keepTitle = false) => { const r = optimize(s, { precision, keepTitle }); if ('error' in r) throw new Error(r.error); return r.output; };

describe('parse / serialize', () => {
  it('round-trips markup, comments, CDATA and processing instructions', () => {
    const src = '<?xml version="1.0"?><svg a="1"><!-- c --><style><![CDATA[a>b{}]]></style><g/></svg>';
    expect(serialize(parse(src))).toBe(src);
  });
  it('keeps > inside quoted attribute values', () => {
    const n = parse('<svg data-x="a > b" title=\'say "hi"\'/>');
    expect(n[0]).toMatchObject({ name: 'svg', attrs: [['data-x', 'a > b'], ['title', 'say "hi"']] });
    expect(serialize(n)).toBe('<svg data-x="a > b" title=\'say "hi"\'/>');
  });
  it('handles a DOCTYPE with an internal subset', () => {
    expect(parse('<!DOCTYPE svg [<!ENTITY a "b">]><svg/>')[0]).toMatchObject({ type: 'doctype' });
  });
  it('rejects malformed XML with a message', () => {
    expect(() => parse('<svg><g></svg>')).toThrow(/Unexpected/);
    expect(() => parse('<svg>')).toThrow(/never closed/);
    expect(() => parse('<svg a="1>')).toThrow(/attribute value/);
    expect(() => parse('<!-- x')).toThrow(/comment/);
  });
});

describe('parseSvg', () => {
  it('explains empty and non-SVG input', () => {
    expect(parseSvg('  ')).toEqual({ error: expect.stringMatching(/Open an SVG/) });
    expect(parseSvg('<html></html>')).toEqual({ error: expect.stringMatching(/No <svg>/) });
    expect(parseSvg('not xml < at all')).toEqual({ error: expect.stringMatching(/isn't valid/) });
  });
});

describe('sizes', () => {
  it('converts length units to CSS px', () => {
    expect(lengthPx('120')).toBe(120);
    expect(lengthPx('1in')).toBe(96);
    expect(lengthPx('25.4mm')).toBeCloseTo(96);
    expect(lengthPx('100%')).toBeNull();
    expect(lengthPx('0')).toBeNull();
    expect(lengthPx(undefined)).toBeNull();
  });
  it('falls back to the viewBox, then to 300×150', () => {
    expect(intrinsicSize(svgOf(SAMPLE))).toEqual({ w: 120, h: 80, from: 'attributes' });
    expect(intrinsicSize(svgOf('<svg viewBox="0 0 24 12"/>'))).toEqual({ w: 24, h: 12, from: 'viewBox' });
    expect(intrinsicSize(svgOf('<svg width="48" viewBox="0 0 24 12"/>'))).toEqual({ w: 48, h: 24, from: 'attributes' });
    expect(intrinsicSize(svgOf('<svg width="100%"/>'))).toEqual({ w: 300, h: 150, from: 'default' });
  });
  it('sets pixel size and adds a viewBox when missing', () => {
    const p = parseSvg('<svg width="10" height="5"><rect/></svg>');
    if ('error' in p) throw new Error();
    expect(withSize(p.nodes, 40, 20)).toBe('<svg viewBox="0 0 10 5" width="40" height="20"><rect/></svg>');
  });
  it('computes PNG sizes with caps', () => {
    expect(pngSize({ w: 120, h: 80 }, 2, null)).toEqual({ w: 240, h: 160 });
    expect(pngSize({ w: 120, h: 80 }, null, 600)).toEqual({ w: 600, h: 400 });
    expect(pngSize({ w: 120, h: 80 }, null, 0)).toHaveProperty('error');
    expect(pngSize({ w: 10000, h: 10000 }, 2, null)).toHaveProperty('error');
    expect(pngSize({ w: 10000, h: 10000 }, 1, null)).toHaveProperty('error'); // 100 MP
  });
});

describe('inspect', () => {
  it('counts elements of the sample', () => {
    const r = inspect(svgOf(SAMPLE));
    expect(r.total).toBe(3);
    expect(r.elements).toEqual([{ tag: 'circle', count: 1 }, { tag: 'rect', count: 1 }, { tag: 'svg', count: 1 }]);
    expect(r).toMatchObject({ scripts: 0, handlers: [], externalRefs: [], foreignObjects: 0, viewBox: '0 0 120 80' });
  });
  it('flags scripts, handlers, external references and foreignObject', () => {
    const r = inspect(svgOf(`<svg onload="x()"><script>alert(1)</script><a href="javascript:void(0)"/><use href="#ok"/>
      <image xlink:href="https://example.com/a.png"/><image href="data:image/png;base64,AA"/>
      <style>@import "other.css"; .a{fill:url(#g)} .b{background:url('http://example.org/x.png')}</style>
      <rect style="fill:url(https://example.net/p.svg#a)"/><foreignObject/></svg>`));
    expect(r.scripts).toBe(1);
    expect(r.handlers).toEqual(['onload on <svg>', 'javascript: link on <a>']);
    expect(r.externalRefs).toEqual(['https://example.com/a.png', 'other.css', 'http://example.org/x.png', 'https://example.net/p.svg#a']);
    expect(r.foreignObjects).toBe(1);
    expect(r.embeddedImages).toBe(1);
  });
});

describe('roundNumbers', () => {
  it('rounds and trims zeros', () => {
    expect(roundNumbers('M10.12345 20.5000L-3.14159,0.0001', 2)).toBe('M10.12 20.5L-3.14,0');
    expect(roundNumbers('1.5e2 2.5', 0)).toBe('150 3');
  });
  it('keeps adjacent numbers apart', () => {
    expect(roundNumbers('1.96.5', 1)).toBe('2 0.5');
    expect(roundNumbers('1-2', 0)).toBe('1-2');
  });
  it('leaves compact arc flags alone', () => {
    expect(roundNumbers('a1 1 0 01.5 1', 1)).toBe('a1 1 0 01.5 1');
  });
  it('does nothing to text without numbers', () => {
    expect(roundNumbers('none', 2)).toBe('none');
  });
});

describe('optimize', () => {
  it('removes the comment from the sample', () => {
    expect(opt(SAMPLE)).toBe(SAMPLE.replace('<!-- comment -->', ''));
  });
  it('removes metadata, desc, title, XML declaration, DOCTYPE and whitespace', () => {
    const src = `<?xml version="1.0"?>\n<!DOCTYPE svg>\n<svg viewBox="0 0 10 10">\n  <title>T</title>\n  <desc>D</desc>\n  <metadata><x/></metadata>\n  <g>\n    <rect width="10"/>\n  </g>\n</svg>\n`;
    expect(opt(src)).toBe('<svg viewBox="0 0 10 10"><g><rect width="10"/></g></svg>');
    expect(opt(src, 2, true)).toBe('<svg viewBox="0 0 10 10"><title>T</title><g><rect width="10"/></g></svg>');
  });
  it('removes editor namespaces, attributes and elements by prefix', () => {
    const src = '<svg xmlns:inkscape="urn:a" xmlns:sodipodi="urn:b" inkscape:version="1"><sodipodi:namedview/><path inkscape:label="L" d="M0 0"/></svg>';
    expect(opt(src)).toBe('<svg><path d="M0 0"/></svg>');
  });
  it('drops empty groups and defs, nested', () => {
    expect(opt('<svg><defs/><g><g></g></g><g id="k"><rect/></g></svg>')).toBe('<svg><g id="k"><rect/></g></svg>');
  });
  it('strips scripts, handlers and javascript: links', () => {
    expect(opt('<svg onload="x()"><script>x()</script><a href="javascript:x()"><rect onclick="y()"/></a></svg>')).toBe('<svg><a><rect/></a></svg>');
  });
  it('rounds numeric attributes only', () => {
    expect(opt('<svg><path id="p1.23456" d="M 1.23456   2.5\n L 3 4"/></svg>', 1)).toBe('<svg><path id="p1.23456" d="M 1.2 2.5 L 3 4"/></svg>');
    expect(opt('<svg><path d="M1.23456 2"/></svg>', -1)).toBe('<svg><path d="M1.23456 2"/></svg>');
  });
  it('keeps whitespace inside text and CDATA in style', () => {
    expect(opt('<svg><text>a <tspan>b</tspan> c</text><style><![CDATA[ .a { } ]]></style></svg>')).toBe('<svg><text>a <tspan>b</tspan> c</text><style><![CDATA[ .a { } ]]></style></svg>');
  });
  it('drops an unused xlink namespace but keeps a used one', () => {
    expect(opt('<svg xmlns:xlink="x"><rect/></svg>')).toBe('<svg><rect/></svg>');
    expect(opt('<svg xmlns:xlink="x"><use xlink:href="#a"/></svg>')).toBe('<svg xmlns:xlink="x"><use xlink:href="#a"/></svg>');
  });
  it('returns an error for bad input', () => {
    expect(optimize('', { precision: 2, keepTitle: false })).toHaveProperty('error');
    expect(optimize('<svg>', { precision: 2, keepTitle: false })).toHaveProperty('error');
  });
});
