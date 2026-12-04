import { describe, it, expect } from 'vitest';
import { xLength, mastodonLength, graphemeCount, findUrls, stats, PLATFORMS, countFor } from './logic';

describe('xLength (twitter-text v3 weighting)', () => {
  it('counts Latin text 1 per character', () => {
    expect(xLength('Hello world')).toBe(11);
    expect(xLength('')).toBe(0);
    expect(xLength('café')).toBe(4);
    expect(xLength('é'.normalize('NFD'))).toBe(1); // NFC first
  });
  it('counts CJK and emoji as 2', () => {
    expect(xLength('日本語')).toBe(6);
    expect(xLength('👍')).toBe(2);
    expect(xLength('👍🏽')).toBe(2);
    expect(xLength('👨‍👩‍👧')).toBe(2);
    expect(xLength('🇮🇩')).toBe(2);
  });
  it('counts every link as 23, whatever its length', () => {
    expect(xLength('Read https://example.com/a/very/long/path/that/goes/on')).toBe(5 + 23);
    expect(xLength('see example.com.')).toBe(4 + 23 + 1);
    expect(xLength('http://a.co')).toBe(23);
  });
  it('does not treat emails as links', () => {
    expect(xLength('ana@example.com')).toBe(15);
  });
});

describe('other counters', () => {
  it('graphemes count emoji sequences once', () => {
    expect(graphemeCount('👨‍👩‍👧 hi')).toBe(4);
    expect(graphemeCount('')).toBe(0);
  });
  it('mastodon counts links as 23', () => {
    expect(mastodonLength('Go https://example.com/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')).toBe(3 + 23);
  });
  it('every platform has a counter and limit', () => {
    for (const p of PLATFORMS) expect(countFor(p, 'abc')).toBe(3);
    expect(PLATFORMS.find((p) => p.id === 'bluesky')!.limit).toBe(300);
  });
});

describe('findUrls and stats', () => {
  it('trims trailing punctuation', () => {
    const s = 'Go to (https://x.org/a).';
    const [u] = findUrls(s);
    expect(s.slice(u.start, u.end)).toBe('https://x.org/a');
  });
  it('counts words, hashtags, mentions and links', () => {
    const r = stats('Hi @ana_b! #Summer2024 #123 and www.example.org — don’t stop.\nBye');
    expect(r).toEqual({ characters: 65, words: 9, lines: 2, hashtags: 1, mentions: 1, links: 1 });
  });
  it('does not count emails as mentions or links', () => {
    expect(stats('mail ana@example.com, ping @bob')).toMatchObject({ mentions: 1, links: 0 });
  });
  it('handles empty input', () => {
    expect(stats('')).toEqual({ characters: 0, words: 0, lines: 0, hashtags: 0, mentions: 0, links: 0 });
  });
});
