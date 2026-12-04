import { describe, expect, it } from 'vitest';
import { byName, embedKind, mmToPt, pageFor, placeImage, pxToPt, validate } from './logic';

const near = (r: { x: number; y: number; w: number; h: number }, x: number, y: number, w: number, h: number) => {
  expect(r.x).toBeCloseTo(x, 6); expect(r.y).toBeCloseTo(y, 6);
  expect(r.w).toBeCloseTo(w, 6); expect(r.h).toBeCloseTo(h, 6);
};

describe('units', () => {
  it('px and mm to points', () => {
    expect(pxToPt(96)).toBe(72);
    expect(mmToPt(25.4)).toBe(72);
    expect(mmToPt(10)).toBeCloseTo(28.3465, 4);
  });
});

describe('pageFor', () => {
  it('fits the page to the image plus margins', () => {
    expect(pageFor(800, 600, 'fit', 'auto', 10)).toEqual([620, 470]);
  });
  it('turns paper to match the image when auto', () => {
    expect(pageFor(800, 600, 'a4', 'auto', 0)).toEqual([841.89, 595.28]);
    expect(pageFor(600, 800, 'a4', 'auto', 0)).toEqual([595.28, 841.89]);
    expect(pageFor(600, 600, 'letter', 'auto', 0)).toEqual([612, 792]); // square stays portrait
    expect(pageFor(800, 600, 'letter', 'portrait', 0)).toEqual([612, 792]);
    expect(pageFor(600, 800, 'legal', 'landscape', 0)).toEqual([1008, 612]);
  });
});

describe('placeImage', () => {
  it('contain fits and centres', () => {
    near(placeImage(600, 800, 1000, 500, 0, 'contain'), 0, 250, 600, 300);
    near(placeImage(600, 800, 1000, 500, 50, 'contain'), 50, 275, 500, 250);
  });
  it('cover fills and overflows the short side', () => {
    near(placeImage(600, 800, 1000, 500, 0, 'cover'), -500, 0, 1600, 800);
  });
  it('original is 96 ppi, shrunk only when too big', () => {
    near(placeImage(600, 800, 400, 200, 0, 'original'), 150, 325, 300, 150);
    near(placeImage(600, 800, 4000, 2000, 0, 'original'), 0, 250, 600, 300);
  });
  it('margins larger than the page give an empty rect, not NaN', () => {
    const r = placeImage(100, 100, 10, 10, 80, 'contain');
    expect(r.w).toBe(0);
    expect(Number.isFinite(r.x)).toBe(true);
  });
});

describe('helpers', () => {
  it('natural name order', () => {
    expect(byName([{ name: 'img10.png' }, { name: 'IMG2.png' }, { name: 'img1.png' }]).map((f) => f.name)).toEqual(['img1.png', 'IMG2.png', 'img10.png']);
  });
  it('embed kinds', () => {
    expect(embedKind('image/png', 'a.png')).toBe('png');
    expect(embedKind('image/jpeg', 'a.jpg')).toBe('jpeg');
    expect(embedKind('', 'A.JPEG')).toBe('jpeg');
    expect(embedKind('image/webp', 'a.webp')).toBe('redraw');
    expect(embedKind('', 'a.gif')).toBe('redraw');
  });
  it('validates margins', () => {
    expect(validate({ margin: 10, page: 'a4' })).toBeNull();
    expect(validate({ margin: -1, page: 'a4' })).toMatch(/Margins/);
    expect(validate({ margin: NaN, page: 'fit' })).toMatch(/Margins/);
  });
});
