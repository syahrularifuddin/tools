import { describe, it, expect } from 'vitest';
import { STACKS, PAIRS, stack, validate, pairCss, ratio } from './logic';

describe('font pairing data', () => {
  it('every pair points at real stacks, ids are unique', () => {
    const ids = new Set(STACKS.map((s) => s.id));
    expect(ids.size).toBe(STACKS.length);
    expect(new Set(PAIRS.map((p) => p.id)).size).toBe(PAIRS.length);
    for (const p of PAIRS) { expect(ids.has(p.heading)).toBe(true); expect(ids.has(p.body)).toBe(true); }
  });
  it('every stack ends in a generic family and loads nothing remote', () => {
    for (const s of STACKS) {
      expect(s.css).toMatch(/(serif|sans-serif|monospace)$/);
      expect(s.css).not.toMatch(/url\(|@import/);
    }
  });
  it('unknown ids fall back to the system stack', () => {
    expect(stack('nope').id).toBe('system');
  });
});

describe('validate and CSS', () => {
  const z = { heading: 40, body: 16, lineHeight: 1.6 };
  it('validates sizes', () => {
    expect(validate(z)).toBeNull();
    expect(validate({ ...z, heading: NaN })).toMatch(/Heading/);
    expect(validate({ ...z, body: 4 })).toMatch(/Body/);
    expect(validate({ ...z, lineHeight: 5 })).toMatch(/Line height/);
  });
  it('writes CSS with rem sizes', () => {
    const css = pairCss('didone', 'humanist', z);
    expect(css).toContain('--font-heading: Didot,');
    expect(css).toContain('--font-body: Seravek,');
    expect(css).toContain('font-size: 1rem; /* 16px */');
    expect(css).toContain('font-size: 2.5rem; /* 40px */');
    expect(css).toContain('line-height: 1.6;');
    expect(ratio(z)).toBe(2.5);
  });
});
