import { describe, it, expect } from 'vitest';
import { validate, label, fontSize, toSvg, fileName } from './logic';

describe('validate', () => {
  it('accepts normal sizes', () => expect(validate(1200, 630)).toBeNull());
  it('rejects junk, fractions, zero and huge sizes', () => {
    expect(validate(NaN, 10)).toMatch(/Enter/);
    expect(validate(10.5, 10)).toMatch(/whole/);
    expect(validate(0, 10)).toMatch(/at least/);
    expect(validate(9000, 10)).toMatch(/at most/);
    expect(validate(8000, 8000)).toMatch(/too big/);
  });
});

describe('label', () => {
  it('defaults to the dimensions', () => expect(label({ w: 300, h: 200, text: '  ' })).toBe('300 × 200'));
  it('uses custom text', () => expect(label({ w: 300, h: 200, text: 'Hero' })).toBe('Hero'));
});

describe('fontSize', () => {
  it('is limited by width for long text', () => expect(fontSize(600, 600, 'x'.repeat(10))).toBe(70));
  it('is limited by height for short text', () => expect(fontSize(1000, 100, 'ab')).toBe(30));
  it('never drops below 1', () => expect(fontSize(1, 1, 'long label')).toBe(1));
  it('accounts for several lines', () => expect(fontSize(1000, 300, 'a\nb\nc')).toBe(30));
});

describe('toSvg', () => {
  it('writes size, colours and centred text', () => {
    const svg = toSvg({ w: 300, h: 150, bg: '#cccccc', fg: '#333333', text: '' });
    expect(svg).toContain('width="300" height="150" viewBox="0 0 300 150"');
    expect(svg).toContain('fill="#cccccc"');
    expect(svg).toContain('<tspan x="150" y="75">300 × 150</tspan>');
  });
  it('escapes markup in text and colours', () => {
    const svg = toSvg({ w: 100, h: 100, bg: '"><script>', fg: '#000', text: '<b>&</b>' });
    expect(svg).not.toContain('<script>');
    expect(svg).not.toContain('<b>');
    expect(svg).toContain('&lt;b&gt;&amp;&lt;/b&gt;');
  });
});

it('names files by size', () => expect(fileName(640, 480, 'png')).toBe('placeholder-640x480.png'));
