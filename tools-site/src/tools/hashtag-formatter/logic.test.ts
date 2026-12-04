import { describe, it, expect } from 'vitest';
import { phrases, toTag, formatHashtags, type Options } from './logic';

const o: Options = { style: 'camel', dedupe: true, limit: 30, stripAccents: false };

describe('phrases', () => {
  it('splits on commas/lines when present, otherwise on spaces', () => {
    expect(phrases('summer sale, beach day\nsunset')).toEqual(['summer sale', 'beach day', 'sunset']);
    expect(phrases('#summer #beach  sun')).toEqual(['summer', 'beach', 'sun']);
    expect(phrases('  ,, \n')).toEqual([]);
  });
});

describe('toTag', () => {
  it('styles', () => {
    expect(toTag('summer sale', 'camel', false)).toBe('SummerSale');
    expect(toTag('Summer Sale', 'lower', false)).toBe('summersale');
    expect(toTag('summer Sale', 'keep', false)).toBe('summerSale');
    expect(toTag("rock 'n' roll!", 'camel', false)).toBe('RockNRoll');
    expect(toTag('#already_tagged', 'keep', false)).toBe('already_tagged');
  });
  it('keeps or strips accents', () => {
    expect(toTag('café crème', 'camel', false)).toBe('CaféCrème');
    expect(toTag('café crème', 'camel', true)).toBe('CafeCreme');
    expect(toTag('東京 旅行', 'camel', false)).toBe('東京旅行');
  });
});

describe('formatHashtags', () => {
  it('dedupes case-insensitively and reports it', () => {
    const r = formatHashtags('summer sale, beach day, Summer Sale', o);
    expect(r.tags).toEqual(['#SummerSale', '#BeachDay']);
    expect(r.duplicates).toBe(1);
  });
  it('keeps duplicates when asked', () => {
    expect(formatHashtags('a, A', { ...o, dedupe: false }).tags).toEqual(['#A', '#A']);
  });
  it('applies the limit', () => {
    const r = formatHashtags('a b c d e', { ...o, limit: 3 });
    expect(r.tags).toEqual(['#A', '#B', '#C']);
    expect(r.dropped).toBe(2);
    expect(formatHashtags('a b c d e', { ...o, limit: 0 }).tags).toHaveLength(5);
  });
  it('drops number-only and empty tags', () => {
    const r = formatHashtags('2024, !!!, top 10', o);
    expect(r.tags).toEqual(['#Top10']);
    expect(r.invalid).toEqual(['2024', '!!!']);
  });
  it('handles empty input', () => {
    expect(formatHashtags('', o)).toEqual({ tags: [], duplicates: 0, dropped: 0, invalid: [] });
  });
});
