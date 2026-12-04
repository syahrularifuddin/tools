import { describe, it, expect } from 'vitest';
import { buildQuery, encodePart, withQuery } from './logic';

describe('buildQuery', () => {
  it('encodes keys and values (RFC 3986 style by default)', () => {
    expect(buildQuery([{ k: 'q', v: 'halo tools' }, { k: 'city', v: 'São Paulo' }, { k: 'a&b', v: '1=2' }]))
      .toBe('q=halo%20tools&city=S%C3%A3o%20Paulo&a%26b=1%3D2');
  });
  it('can write spaces as +', () => {
    expect(buildQuery([{ k: 'q', v: 'a b+c' }], true)).toBe('q=a+b%2Bc');
  });
  it('skips empty keys, keeps empty values', () => {
    expect(buildQuery([{ k: ' ', v: 'x' }, { k: ' e ', v: '' }])).toBe('e=');
    expect(buildQuery([])).toBe('');
  });
  it('round-trips through URLSearchParams with emoji', () => {
    const q = buildQuery([{ k: 'e', v: '😀 ok' }, { k: 'e', v: 'two' }], true);
    expect([...new URLSearchParams(q)]).toEqual([['e', '😀 ok'], ['e', 'two']]);
  });
});

describe('encodePart', () => {
  it('does not throw on lone surrogates', () => {
    expect(encodePart('a\uD800b')).toBe('a%EF%BF%BDb');
    expect(encodePart('\uDE00')).toBe('%EF%BF%BD');
  });
});

describe('withQuery', () => {
  it('adds ? or & and keeps the fragment last', () => {
    expect(withQuery('https://example.com/s', 'a=1')).toBe('https://example.com/s?a=1');
    expect(withQuery('https://example.com/s?x=0#top', 'a=1')).toBe('https://example.com/s?x=0&a=1#top');
    expect(withQuery('https://example.com/s?', 'a=1')).toBe('https://example.com/s?a=1');
    expect(withQuery('', 'a=1')).toBe('?a=1');
    expect(withQuery('https://example.com/', '')).toBe('https://example.com/');
  });
});
