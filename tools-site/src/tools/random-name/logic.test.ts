import { describe, expect, it } from 'vitest';
import { makePeople, slugify, toCsvText, toText, validate } from './logic';
import { female, male, last } from './data';
import { seeded } from '../random-number/test-rng';

describe('random names', () => {
  it('has clean, unique lists', () => {
    for (const list of [female, male, last]) {
      expect(new Set(list).size).toBe(list.length);
      expect(list.every((n) => n.length > 1 && slugify(n).length > 1)).toBe(true);
    }
    expect(female.length + male.length).toBeGreaterThanOrEqual(100);
    expect(last.length).toBeGreaterThanOrEqual(80);
  });

  it('slugifies accents and hyphens', () => {
    expect(slugify('Lucía')).toBe('lucia');
    expect(slugify('Björn')).toBe('bjorn');
    expect(slugify('Min-ji')).toBe('minji');
  });

  it('derives email and username from the name', () => {
    const [p] = makePeople(1, 'any', seeded(1));
    expect(p.email).toBe(`${slugify(p.first)}.${slugify(p.last)}@example.com`);
    expect(p.username).toMatch(new RegExp(`^${slugify(p.first)}${slugify(p.last)[0]}\\d{2}$`));
    expect(p.email).toMatch(/^[a-z0-9.]+@example\.com$/);
  });

  it('filters by gender and is deterministic with a seed', () => {
    const fs = makePeople(200, 'female', seeded(2));
    expect(fs.every((p) => female.includes(p.first))).toBe(true);
    expect(makePeople(200, 'male', seeded(2)).every((p) => male.includes(p.first))).toBe(true);
    expect(makePeople(10, 'any', seeded(5))).toEqual(makePeople(10, 'any', seeded(5)));
  });

  it('uses the whole list over many draws', () => {
    const seen = new Set(makePeople(5000, 'any', seeded(3)).map((p) => p.last));
    expect(seen.size).toBe(last.length);
  });

  it('exports text and CSV', () => {
    const ps = [{ first: 'Ayu', last: 'Santoso', email: 'ayu.santoso@example.com', username: 'ayus42' }];
    expect(toText(ps, true, false)).toBe('Ayu Santoso\tayu.santoso@example.com');
    expect(toCsvText(ps, true, true)).toBe('First name,Last name,Email,Username\r\nAyu,Santoso,ayu.santoso@example.com,ayus42');
  });

  it('validates the count', () => {
    expect(validate(10)).toBeNull();
    expect(validate(0)).toMatch(/whole/);
    expect(validate(NaN)).toMatch(/whole/);
    expect(validate(501)).toMatch(/500/);
  });
});
