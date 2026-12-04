import { describe, expect, it } from 'vitest';
import items from './data';
import { searchRef, statusHeadline } from './logic';

describe('http status data', () => {
  it('has unique ids and complete rows', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const i of items) expect(i.summary.length).toBeGreaterThan(10);
    expect(items.length).toBeGreaterThan(55);
  });
  it('knows the classics', () => {
    expect(items.find((i) => i.id === '404')?.title).toBe('404 Not Found');
    expect(items.find((i) => i.id === '418')?.title).toBe("418 I'm a teapot");
    expect(items.find((i) => i.id === '308')?.group).toBe('3xx');
  });
});

describe('searchRef', () => {
  it('ranks an exact title start first', () => {
    expect(searchRef(items, '404')[0].id).toBe('404');
    expect(searchRef(items, 'teapot')[0].id).toBe('418');
  });
  it('ANDs words and ignores case', () => {
    const r = searchRef(items, 'RATE limit');
    expect(r.map((i) => i.id)).toContain('429');
  });
  it('filters by group', () => {
    const r = searchRef(items, '', '5xx');
    expect(r.every((i) => i.group === '5xx')).toBe(true);
    expect(searchRef(items, 'redirect', '4xx').length).toBe(0);
  });
  it('returns everything for an empty query and nothing for junk', () => {
    expect(searchRef(items, '   ').length).toBe(items.length);
    expect(searchRef(items, 'zzqx')).toEqual([]);
  });
});

describe('statusHeadline', () => {
  it('names known codes', () => expect(statusHeadline('429', items)?.value).toBe('Too Many Requests'));
  it('flags unassigned codes by class', () => expect(statusHeadline('299', items)).toMatchObject({ value: 'Unassigned' }));
  it('ignores non-codes', () => {
    expect(statusHeadline('600', items)).toBeNull();
    expect(statusHeadline('not found', items)).toBeNull();
  });
});
