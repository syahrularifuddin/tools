import { describe, it, expect } from 'vitest';
import { cleanText, cleanUrl, matcher, parseList, TRACKING_PARAMS, UTM_PARAMS } from './logic';

const all = matcher(TRACKING_PARAMS);

describe('cleanUrl', () => {
  it('removes tracking params and keeps the rest byte-for-byte', () => {
    expect(cleanUrl('https://example.com/p?id=7&utm_source=x&q=a%20b+c&fbclid=abc#top', all))
      .toEqual({ url: 'https://example.com/p?id=7&q=a%20b+c#top', removed: ['utm_source', 'fbclid'] });
  });
  it('drops the ? when nothing is left', () => {
    expect(cleanUrl('https://example.com/?utm_medium=email&gclid=1', all).url).toBe('https://example.com/');
  });
  it('leaves URLs without tracking untouched', () => {
    expect(cleanUrl('https://example.com/?a=1&&b=2', all)).toEqual({ url: 'https://example.com/?a=1&&b=2', removed: [] });
  });
  it('matches keys case-insensitively and after decoding', () => {
    expect(cleanUrl('https://example.com/?UTM_Source=x&utm%5Fcampaign=y&k=1', all).url).toBe('https://example.com/?k=1');
  });
  it('optionally drops the fragment', () => {
    expect(cleanUrl('https://example.com/a#b', all, true).url).toBe('https://example.com/a');
    expect(cleanUrl('https://example.com/a?gclid=1#b', all, true).url).toBe('https://example.com/a');
  });
  it('wildcards only match what they say', () => {
    const utm = matcher(UTM_PARAMS);
    expect(utm('utm_term')).toBe(true);
    expect(utm('fbclid')).toBe(false);
    expect(utm('xutm_term')).toBe(false);
    expect(matcher(['a.b'])('axb')).toBe(false); // dots are literal
  });
});

describe('cleanText', () => {
  it('cleans every URL inside text and keeps sentence punctuation', () => {
    const r = cleanText('See https://example.com/a?utm_source=n&id=1. Also (www.example.org/b?fbclid=z)!', TRACKING_PARAMS);
    expect(r.text).toBe('See https://example.com/a?id=1. Also (www.example.org/b)!');
    expect(r).toMatchObject({ urls: 2, changed: 2, removed: ['utm_source', 'fbclid'] });
  });
  it('keeps balanced brackets inside a URL', () => {
    expect(cleanText('https://example.com/wiki/A_(b)?gclid=1', TRACKING_PARAMS).text).toBe('https://example.com/wiki/A_(b)');
  });
  it('treats a bare token without scheme as one URL', () => {
    expect(cleanText('example.com/p?utm_source=x&id=2', TRACKING_PARAMS).text).toBe('example.com/p?id=2');
  });
  it('handles empty input, Unicode and text with no URLs', () => {
    expect(cleanText('', TRACKING_PARAMS)).toMatchObject({ text: '', urls: 0, changed: 0 });
    expect(cleanText('héllo 👋 world', TRACKING_PARAMS).text).toBe('héllo 👋 world');
    expect(cleanText('https://example.com/ü?q=😀&utm_id=1', TRACKING_PARAMS).text).toBe('https://example.com/ü?q=😀');
  });
  it('ignores malformed escapes', () => {
    expect(cleanText('https://example.com/?a=%E0%A4%A&utm_source=1', TRACKING_PARAMS).text).toBe('https://example.com/?a=%E0%A4%A');
  });
});

describe('parseList', () => {
  it('splits lines and commas', () => expect(parseList(' a\n\nb, c ')).toEqual(['a', 'b', 'c']));
});
