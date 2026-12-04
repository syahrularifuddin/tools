import { describe, expect, it } from 'vitest';
import { cleanFlags, compile, runRegex, type RegexReq } from './logic';
import { explainRegex } from './explain';

const req = (over: Partial<RegexReq>): RegexReq => ({ pattern: '', flags: 'g', text: '', replacement: '', group: '0', unique: false, dropEmpty: false, ...over });

describe('cleanFlags / compile', () => {
  it('keeps known flags once, drops v when u is set', () => {
    expect(cleanFlags('ggimzu')).toBe('gimu');
    expect(cleanFlags('uv')).toBe('u');
    expect(cleanFlags('v')).toBe('v');
  });
  it('returns a message for invalid patterns', () => {
    expect(compile('(a', '')).toMatch(/Unterminated group/i);
    expect(compile('a', 'g')).toBeInstanceOf(RegExp);
  });
});

describe('runRegex', () => {
  it('finds all matches with named groups', () => {
    const r = runRegex(req({ pattern: '(?<user>\\w+)@(?<host>[\\w.]+)', text: 'ana@example.com, budi@example.org' }));
    expect(r.total).toBe(2);
    expect(r.matches[0]).toMatchObject({ index: 0, end: 15, text: 'ana@example.com' });
    expect(r.matches[1].groups).toEqual([{ name: 'user', value: 'budi', index: 17 }, { name: 'host', value: 'example.org', index: 22 }]);
    expect(r.groupLabels).toEqual(['user', 'host']);
  });
  it('maps names when unnamed groups come first', () => {
    const r = runRegex(req({ pattern: '(a)(?:b)(?<x>c)(?<=c)(d)?', text: 'abc' }));
    expect(r.matches[0].groups.map((g) => [g.name, g.value])).toEqual([['1', 'a'], ['x', 'c'], ['3', null]]);
    expect(r.groupLabels).toEqual(['1', 'x', '3']);
  });
  it('handles duplicate named groups across alternatives', () => {
    const r = runRegex(req({ pattern: '(?<y>\\d{4})-\\d\\d|\\d\\d-(?<y>\\d{4})', text: '2024-03 03-2025', group: 'y' }));
    expect(r.groupLabels).toEqual(['y', 'y']);
    expect(r.extracted).toEqual(['2024', '2025']);
  });
  it('without g finds only the first match', () => {
    expect(runRegex(req({ pattern: '\\d', flags: '', text: 'a1b2' })).total).toBe(1);
  });
  it('terminates on zero-length matches, stepping whole code points in u mode', () => {
    const r = runRegex(req({ pattern: '', flags: 'gu', text: 'a😀b' }));
    expect(r.matches.map((m) => m.index)).toEqual([0, 1, 3, 4]);
    expect(runRegex(req({ pattern: 'x*', text: 'abc' })).total).toBe(4);
  });
  it('builds highlight segments that cover the text', () => {
    const r = runRegex(req({ pattern: 'o', text: 'foo bar' }));
    expect(r.segments).toEqual([{ text: 'f', hit: null }, { text: 'o', hit: 0 }, { text: 'o', hit: 1 }, { text: ' bar', hit: null }]);
    expect(r.segments.map((s) => s.text).join('')).toBe('foo bar');
  });
  it('replaces with group references', () => {
    expect(runRegex(req({ pattern: '(\\w+)@(\\w+)', text: 'ana@site', replacement: '$2 <- $1' })).replaced).toBe('site <- ana');
    expect(runRegex(req({ pattern: '(?<y>\\d{4})-(?<m>\\d\\d)', text: '2026-12', replacement: '$<m>/$<y>' })).replaced).toBe('12/2026');
  });
  it('splits, optionally dropping empty parts', () => {
    expect(runRegex(req({ pattern: '\\s*[,;]\\s*', text: 'a, b;;c' })).parts).toEqual(['a', 'b', '', 'c']);
    expect(runRegex(req({ pattern: '\\s*[,;]\\s*', text: 'a, b;;c', dropEmpty: true })).parts).toEqual(['a', 'b', 'c']);
  });
  it('extracts a group, optionally unique', () => {
    const base = { pattern: '(?<user>\\w+)@(\\w+)', text: 'a@x b@y a@x' };
    expect(runRegex(req({ ...base, group: 'user' })).extracted).toEqual(['a', 'b', 'a']);
    expect(runRegex(req({ ...base, group: '2', unique: true })).extracted).toEqual(['x', 'y']);
    expect(runRegex(req({ ...base, group: '0', unique: true })).extracted).toEqual(['a@x', 'b@y']);
  });
  it('caps the match list', () => {
    const r = runRegex(req({ pattern: '.', text: 'x'.repeat(1500) }));
    expect(r.matches).toHaveLength(1000);
    expect(r.total).toBe(1500);
    expect(r.capped).toBe(true);
  });
  it('handles empty text and throws on a bad pattern', () => {
    expect(runRegex(req({ pattern: 'a', text: '' })).total).toBe(0);
    expect(() => runRegex(req({ pattern: '[' }))).toThrow();
  });
});

describe('explainRegex', () => {
  it('tokenises a typical pattern', () => {
    const t = explainRegex('^(?<y>\\d{4})-[^a-z]+?|foo$');
    expect(t.map((x) => x.text)).toEqual(['^', '(?<y>', '\\d', '{4}', ')', '-', '[^a-z]', '+?', '|', 'foo', '$']);
    expect(t[1].desc).toContain('named capture group "y"');
    expect(t[3].desc).toContain('exactly 4 times');
    expect(t[2].depth).toBe(1);
    expect(t[7].desc).toContain('as few times as possible');
  });
  it('applies a quantifier to the last literal character only', () => {
    expect(explainRegex('abc+').map((x) => x.text)).toEqual(['ab', 'c', '+']);
  });
  it('describes escapes, properties, backreferences and lookarounds', () => {
    const t = explainRegex('\\p{L}\\k<n>\\1(?<!x)\\.\\u{1F600}');
    expect(t.map((x) => x.desc)).toEqual([
      'a character with Unicode property L', 'the same text as group "n" matched', 'the same text as group 1 matched',
      'start of negative lookbehind: not preceded by', 'the text "x"', 'end of group', 'the text "."', 'the character U+1F600',
    ]);
  });
  it('keeps emoji literals whole and handles empty input', () => {
    expect(explainRegex('😀+').map((x) => x.text)).toEqual(['😀', '+']);
    expect(explainRegex('')).toEqual([]);
  });
});
