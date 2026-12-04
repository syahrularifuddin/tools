import { describe, expect, it } from 'vitest';
import { patterns } from './patterns';
import { matches, search, testerHash } from './logic';

describe('pattern catalogue', () => {
  it('has about 40 unique patterns', () => {
    expect(patterns.length).toBeGreaterThanOrEqual(40);
    expect(new Set(patterns.map((p) => p.id)).size).toBe(patterns.length);
  });
  for (const p of patterns) {
    it(`${p.id}: matches its examples and rejects the counter-examples`, () => {
      expect(p.ok.length).toBeGreaterThan(0);
      expect(p.bad.length).toBeGreaterThan(0);
      for (const v of p.ok) expect(matches(p, v), `should match ${JSON.stringify(v)}`).toBe(true);
      for (const v of p.bad) expect(matches(p, v), `should not match ${JSON.stringify(v)}`).toBe(false);
      // Validators are anchored at both ends; find patterns carry the g flag.
      if (p.find) expect(p.flags).toContain('g');
      else expect(p.pattern.startsWith('^') && p.pattern.endsWith('$')).toBe(true);
    });
  }
});

describe('search / testerHash', () => {
  it('filters by words and category', () => {
    expect(search(patterns, 'uuid', '').map((p) => p.id)).toEqual(['uuid']);
    expect(search(patterns, 'indonesian', 'Contact').map((p) => p.id)).toEqual(['phone-id', 'postal-id']);
    expect(search(patterns, '', 'Security')).toHaveLength(1);
    expect(search(patterns, 'zzzz', '')).toEqual([]);
  });
  it('builds a fragment the tester can read', () => {
    const p = patterns.find((x) => x.id === 'iso-date')!;
    const q = new URLSearchParams(testerHash(p));
    expect(q.get('pattern')).toBe(p.pattern);
    expect(q.get('flags')).toBe('gm');
    expect(q.get('text')!.split('\n')).toEqual([...p.ok, ...p.bad]);
    expect(new URLSearchParams(testerHash(patterns.find((x) => x.id === 'emoji')!)).get('flags')).toBe('gu');
  });
});
