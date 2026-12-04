import { describe, it, expect } from 'vitest';
import { SIZES, sizeFor, contentBox, wrapText, fitText, textUnit, coverRect, gradientLine } from './logic';

const mono = (s: string) => s.length * 10; // every character 10 px wide

describe('sizes', () => {
  it('has the published platform sizes', () => {
    const by = Object.fromEntries(SIZES.map((s) => [s.id, `${s.w}x${s.h}`]));
    expect(by).toMatchObject({
      og: '1200x630', 'instagram-post': '1080x1080', 'instagram-story': '1080x1920', 'x-post': '1600x900',
      'x-header': '1500x500', 'linkedin-post': '1200x627', 'linkedin-banner': '1584x396',
      'youtube-thumbnail': '1280x720', 'youtube-banner': '2560x1440',
    });
  });
  it('validates custom sizes', () => {
    expect(sizeFor('custom', 800, 400)).toMatchObject({ w: 800, h: 400 });
    expect(sizeFor('custom', 10, 400)).toHaveProperty('error');
    expect(sizeFor('custom', 5000, 400)).toHaveProperty('error');
    expect(sizeFor('custom', 800.5, 400)).toHaveProperty('error');
    expect(sizeFor('custom', NaN, 400)).toHaveProperty('error');
    expect(sizeFor('nope', 0, 0)).toMatchObject({ w: 1200, h: 630 });
  });
});

describe('contentBox', () => {
  it('insets by padding of the short side', () => {
    expect(contentBox(1200, 630, 0.1)).toEqual({ x: 63, y: 63, w: 1074, h: 504 });
  });
  it('centres inside the safe area', () => {
    expect(contentBox(2560, 1440, 0, { w: 1546, h: 423 })).toEqual({ x: 507, y: 508.5, w: 1546, h: 423 });
  });
});

describe('wrapText', () => {
  it('wraps greedily on spaces', () => {
    expect(wrapText('aaa bbb ccc', 70, mono)).toEqual(['aaa bbb', 'ccc']);
  });
  it('keeps explicit line breaks and blank lines', () => {
    expect(wrapText('one\n\ntwo', 100, mono)).toEqual(['one', '', 'two']);
  });
  it('breaks words longer than the line', () => {
    expect(wrapText('abcdefghij', 40, mono)).toEqual(['abcd', 'efgh', 'ij']);
  });
  it('handles empty text', () => {
    expect(wrapText('', 100, mono)).toEqual(['']);
  });
});

describe('fitText', () => {
  const measure = (s: string, px: number) => s.length * px * 0.5;
  it('fits a short title at the default size', () => {
    const l = fitText({ title: 'Hello', subtitle: 'World', footer: '' }, { w: 860, h: 480 }, measure);
    expect(l.title.size).toBe(76);
    expect(l.title.lines).toEqual(['Hello']);
    expect(l.footer.lines).toEqual([]);
  });
  it('shrinks long text until it fits the box', () => {
    const long = 'word '.repeat(200);
    const l = fitText({ title: long, subtitle: long, footer: 'example.com' }, { w: 1000, h: 480 }, measure);
    expect(l.height).toBeLessThanOrEqual(480);
    expect(l.title.size).toBeLessThan(76);
  });
  it('never returns a size below 8 px even for absurd text', () => {
    const l = fitText({ title: 'x'.repeat(50000), subtitle: '', footer: '' }, { w: 100, h: 50 }, measure);
    expect(l.title.size).toBeGreaterThanOrEqual(8);
  });
});

describe('coverRect', () => {
  it('crops the sides of a wide image', () => {
    expect(coverRect(2000, 1000, 1000, 1000)).toEqual({ sx: 500, sy: 0, sw: 1000, sh: 1000 });
  });
  it('crops top and bottom of a tall image', () => {
    expect(coverRect(1000, 2000, 1200, 600)).toEqual({ sx: 0, sy: 750, sw: 1000, sh: 500 });
  });
});

describe('gradientLine (CSS angle semantics)', () => {
  it('90deg runs left to right through the middle', () => {
    expect(gradientLine(200, 100, 90)).toEqual({ x0: 0, y0: 50, x1: 200, y1: 50 });
  });
  it('180deg runs top to bottom', () => {
    expect(gradientLine(200, 100, 180)).toEqual({ x0: 100, y0: 0, x1: 100, y1: 100 });
  });
  it('45deg on a square reaches the corners', () => {
    const g = gradientLine(100, 100, 45);
    expect(g.x0).toBeCloseTo(0); expect(g.y0).toBeCloseTo(100);
    expect(g.x1).toBeCloseTo(100); expect(g.y1).toBeCloseTo(0);
  });
});

describe('textUnit', () => {
  it('scales with width, but short banners are limited by height', () => {
    expect(textUnit({ w: 860, h: 1000 })).toBe(1);
    expect(textUnit({ w: 1720, h: 320 })).toBe(1);
  });
});
