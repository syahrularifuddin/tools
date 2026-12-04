import { describe, expect, it } from 'vitest';
import { defaults, slugify, slugLines } from './logic';

describe('slugify', () => {
  it('basic titles', () => {
    expect(slugify('Hello, World!')).toBe('hello-world');
    expect(slugify('  10 Tips & Tricks for 2026  ')).toBe('10-tips-and-tricks-for-2026');
    expect(slugify("Don't Panic")).toBe('dont-panic');
  });
  it('transliterates accents and special letters', () => {
    expect(slugify('Crème Brûlée à la Française')).toBe('creme-brulee-a-la-francaise');
    expect(slugify('Straße Øresund Łódź Æsir')).toBe('strasse-oresund-lodz-aesir');
    expect(slugify('ﬁne ﬂour')).toBe('fine-flour');
  });
  it('drops scripts it cannot transliterate, or keeps them when asked', () => {
    expect(slugify('Привет мир 2026')).toBe('2026');
    expect(slugify('Привет Мир', { ...defaults, ascii: false })).toBe('привет-мир');
    expect(slugify('東京 タワー', { ...defaults, ascii: false })).toBe('東京-タワー');
  });
  it('separator, case and ampersand options', () => {
    expect(slugify('Hello Big World', { ...defaults, sep: '_' })).toBe('hello_big_world');
    expect(slugify('Hello Big World', { ...defaults, lower: false })).toBe('Hello-Big-World');
    expect(slugify('Salt & Pepper', { ...defaults, and: false })).toBe('salt-pepper');
  });
  it('max length cuts at a word boundary', () => {
    expect(slugify('the quick brown fox', { ...defaults, max: 12 })).toBe('the-quick');
    expect(slugify('the quick brown fox', { ...defaults, max: 9 })).toBe('the-quick');
    expect(slugify('supercalifragilistic', { ...defaults, max: 5 })).toBe('super');
  });
  it('empty, emoji and junk', () => {
    expect(slugify('')).toBe('');
    expect(slugify('🚀🚀 ---')).toBe('');
    expect(slugify('Launch 🚀 day')).toBe('launch-day');
  });
  it('huge input', () => {
    expect(slugify('Ünïcödé '.repeat(50000)).length).toBe('unicode-'.length * 50000 - 1);
  });
});

describe('slugLines', () => {
  it('one slug per non-empty line', () => {
    expect(slugLines('First Post\n\n  Second Post ')).toEqual([
      { line: 'First Post', slug: 'first-post' },
      { line: 'Second Post', slug: 'second-post' },
    ]);
  });
});
