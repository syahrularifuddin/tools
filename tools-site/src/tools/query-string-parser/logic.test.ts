import { describe, it, expect } from 'vitest';
import { extractQuery, parseQuery, toObject } from './logic';

describe('extractQuery', () => {
  it('takes the part between ? and #', () => {
    expect(extractQuery('https://example.com/p?a=1&b=2#x=9')).toBe('a=1&b=2');
    expect(extractQuery('?a=1')).toBe('a=1');
    expect(extractQuery(' a=1&b=2 ')).toBe('a=1&b=2');
    expect(extractQuery('#a=1')).toBe('a=1');
    expect(extractQuery('https://example.com/p')).toBe('');
    expect(extractQuery('')).toBe('');
  });
});

describe('parseQuery', () => {
  it('decodes + and percent escapes, keeps order and duplicates', () => {
    expect(parseQuery('q=halo+tools&tag=a&tag=b&note=caf%C3%A9&e=&flag')).toEqual([
      ['q', 'halo tools'], ['tag', 'a'], ['tag', 'b'], ['note', 'café'], ['e', ''], ['flag', ''],
    ]);
  });
  it('keeps "=" inside values and skips empty parts', () => {
    expect(parseQuery('a=b=c&&x=%3D')).toEqual([['a', 'b=c'], ['x', '=']]);
  });
  it('handles emoji, surrogate pairs and malformed escapes', () => {
    expect(parseQuery('e=%F0%9F%98%80&raw=😀')).toEqual([['e', '😀'], ['raw', '😀']]);
    expect(parseQuery('bad=%E0%A4%A')[0][1]).toContain('�');
    expect(parseQuery('pct=100%')).toEqual([['pct', '100%']]);
  });
});

describe('toObject', () => {
  it('turns repeated keys into arrays', () => {
    expect(toObject([['a', '1'], ['b', 'x'], ['a', '2'], ['a', '3']])).toEqual({ a: ['1', '2', '3'], b: 'x' });
  });
  it('is safe with a __proto__ key', () => {
    const o = toObject([['__proto__', 'x']]);
    expect(Object.getPrototypeOf(o)).toBe(Object.prototype);
    expect(JSON.stringify(o)).toBe('{"__proto__":"x"}');
  });
});
