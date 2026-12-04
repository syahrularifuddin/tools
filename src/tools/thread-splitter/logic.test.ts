import { describe, it, expect } from 'vitest';
import { splitThread, decorate, validate } from './logic';
import { xLength, graphemeCount } from '../social-character-counter/logic';

const len = (s: string) => s.length;

describe('splitThread', () => {
  it('returns one unnumbered post when everything fits', () => {
    expect(splitThread('Short and sweet.', { limit: 280, count: xLength, numbering: 'suffix' })).toEqual(['Short and sweet.']);
    expect(splitThread('   \n\n ', { limit: 280, count: xLength, numbering: 'suffix' })).toEqual([]);
  });

  it('splits at sentence boundaries and numbers posts', () => {
    const text = 'One two three. Four five six. Seven eight nine.';
    const posts = splitThread(text, { limit: 25, count: len, numbering: 'suffix' });
    expect(posts).toEqual(['One two three. 1/3', 'Four five six. 2/3', 'Seven eight nine. 3/3']);
  });

  it('every post fits the limit, numbering included', () => {
    const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i + 1} is here, with a few words.`).join(' ');
    for (const numbering of ['suffix', 'prefix', 'paren', 'none'] as const) {
      const posts = splitThread(text, { limit: 120, count: xLength, numbering });
      expect(posts.length).toBeGreaterThan(10);
      for (const p of posts) expect(xLength(p)).toBeLessThanOrEqual(120);
    }
  });

  it('widens the reserved numbering when there are 10+ posts', () => {
    const text = Array.from({ length: 30 }, () => 'Lorem ipsum dolor.').join(' ');
    const posts = splitThread(text, { limit: 24, count: len, numbering: 'suffix' });
    expect(posts.at(-1)).toMatch(/ \d+\/\d+$/);
    const n = posts.length;
    expect(n).toBeGreaterThanOrEqual(10);
    expect(posts.at(-1)!.endsWith(` ${n}/${n}`)).toBe(true);
    for (const p of posts) expect(p.length).toBeLessThanOrEqual(24);
  });

  it('falls back to words, then cuts overlong words', () => {
    const posts = splitThread('aaaa bbbb cccc dddd eeee ffff', { limit: 20, count: len, numbering: 'none' });
    expect(posts).toEqual(['aaaa bbbb cccc dddd', 'eeee ffff']);
    const long = splitThread('x'.repeat(50), { limit: 20, count: len, numbering: 'none' });
    expect(long).toEqual(['x'.repeat(20), 'x'.repeat(20), 'x'.repeat(10)]);
  });

  it('keeps paragraph and line breaks inside a post', () => {
    const posts = splitThread('Intro line.\n- one\n- two\n\nNext paragraph.', { limit: 500, count: graphemeCount, numbering: 'suffix' });
    expect(posts).toEqual(['Intro line.\n- one\n- two\n\nNext paragraph.']);
  });

  it('never splits an emoji sequence', () => {
    const fam = '👨‍👩‍👧';
    const posts = splitThread(fam.repeat(30), { limit: 20, count: graphemeCount, numbering: 'none' });
    expect(posts.join('')).toBe(fam.repeat(30));
    for (const p of posts) expect(graphemeCount(p)).toBeLessThanOrEqual(20);
  });
});

describe('decorate and validate', () => {
  it('formats numbering', () => {
    expect(decorate('Hi', 2, 5, 'prefix')).toBe('2/5 Hi');
    expect(decorate('Hi', 2, 5, 'paren')).toBe('Hi (2/5)');
    expect(decorate('Hi', 2, 5, 'none')).toBe('Hi');
  });
  it('rejects silly limits', () => {
    expect(validate(NaN)).toBeTruthy();
    expect(validate(10)).toBeTruthy();
    expect(validate(12.5)).toBeTruthy();
    expect(validate(280)).toBeNull();
  });
});
