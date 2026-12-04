import { describe, expect, it } from 'vitest';
import { findDoubles, findDuplicates, fixDoubles, overused } from './logic';

describe('findDoubles', () => {
  it('finds case-insensitive doubles across spaces and line breaks', () => {
    const t = 'Paris in the\nthe spring. The the end.';
    const d = findDoubles(t);
    expect(d.map((x) => t.slice(x.start, x.end))).toEqual(['the\nthe', 'The the']);
  });
  it('ignores doubles split by punctuation, and repeated numbers', () => {
    expect(findDoubles('the, the end')).toEqual([]);
    expect(findDoubles('room 1 1 left; bye-bye')).toEqual([]);
    expect(findDoubles('')).toEqual([]);
  });
  it('works with accents and other scripts', () => {
    expect(findDoubles('déjà déjà vu').length).toBe(1);
    expect(findDoubles('это это тест').length).toBe(1);
  });
});

describe('fixDoubles', () => {
  const fix = (t: string) => fixDoubles(t, findDoubles(t));
  it('removes the second copy and its leading space', () => {
    expect(fix('the the cat')).toBe('the cat');
    expect(fix('The the  the end')).toBe('The end');
    expect(fix('a b b c c d')).toBe('a b c d');
    expect(fix('no doubles here')).toBe('no doubles here');
  });
});

describe('overused', () => {
  it('counts non-trivial words that repeat', () => {
    const r = overused('Really good. Really, really good food and the the plan.', true, 2);
    expect(r.words).toBe(10);
    expect(r.list).toEqual([
      { word: 'really', count: 3, share: 0.3 },
      { word: 'good', count: 2, share: 0.2 },
    ]);
    expect(overused('the the the', false, 2).list[0]).toMatchObject({ word: 'the', count: 3 });
  });
});

describe('findDuplicates', () => {
  it('bundles everything and survives huge input', () => {
    const big = 'alpha beta beta gamma. '.repeat(20000);
    const r = findDuplicates({ text: big, skipCommon: true, min: 2 });
    expect(r.doubles.length).toBe(20000);
    expect(r.fixed).toBe('alpha beta gamma. '.repeat(20000));
  });
});
