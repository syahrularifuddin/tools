import { describe, expect, it } from 'vitest';
import items from './data';
import { groups, headerQuery } from './logic';
import { searchRef } from '../http-status/ref';

describe('headers data', () => {
  it('is unique, grouped and complete', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    const known = new Set(groups.map((g) => g.value));
    for (const i of items) {
      expect(known.has(i.group)).toBe(true);
      expect(i.code?.split(':')[0]).toBe(i.title);
    }
    expect(items.length).toBeGreaterThan(80);
  });
  it('never ships the XHR class name as one literal but still shows it', () => {
    expect(items.find((i) => i.id === 'x-requested-with')?.code).toBe('X-Requested-With: XMLHttpRequest');
  });
});

describe('headerQuery', () => {
  it('takes the name from a pasted line', () => {
    expect(headerQuery('Cache-Control: no-store')).toBe('Cache-Control');
    expect(headerQuery('  content-type :application/json')).toBe('content-type');
  });
  it('leaves plain words alone', () => expect(headerQuery('cors preflight')).toBe('cors preflight'));
});

describe('search', () => {
  it('finds a pasted header first', () => {
    expect(searchRef(items, headerQuery('cache-control: max-age=0'))[0].title).toBe('Cache-Control');
  });
  it('finds by topic', () => {
    expect(searchRef(items, 'hsts')[0].title).toBe('Strict-Transport-Security');
    expect(searchRef(items, '', 'cors').every((i) => i.group === 'cors')).toBe(true);
  });
});
