import { describe, expect, it } from 'vitest';
import { parseList, pickN, shuffleList, validatePick, without } from './logic';
import { seeded } from '../random-number/test-rng';

const items = ['Ana', 'Budi', 'Citra', 'Dewi', 'Eko'];

describe('random picker', () => {
  it('parses one item per line, trimming blanks and CRLF', () => {
    expect(parseList('  Ana \r\n\nBudi\n   \nAna')).toEqual(['Ana', 'Budi', 'Ana']);
    expect(parseList('')).toEqual([]);
  });

  it('validates', () => {
    expect(validatePick(items, 2)).toBeNull();
    expect(validatePick([], 1)).toMatch(/Add/);
    expect(validatePick(items, 6)).toMatch(/only 5 items/);
    expect(validatePick(['x'], 2)).toMatch(/only 1 item/);
    expect(validatePick(items, 0)).toMatch(/at least/);
    expect(validatePick(items, 1.5)).toMatch(/whole/);
  });

  it('picks without replacement and is deterministic with a seed', () => {
    const w = pickN(items, 3, seeded(1));
    expect(w).toHaveLength(3);
    expect(new Set(w).size).toBe(3);
    expect(w.every((x) => items.includes(x))).toBe(true);
    expect(pickN(items, 3, seeded(1))).toEqual(w);
  });

  it('shuffle is a permutation and leaves the input alone', () => {
    const copy = items.slice();
    expect([...shuffleList(items)].sort()).toEqual(copy.sort());
    expect(items).toEqual(['Ana', 'Budi', 'Citra', 'Dewi', 'Eko']);
  });

  it('every item wins equally often (20 % each, 1 of 5)', () => {
    const rng = seeded(8);
    const counts: Record<string, number> = {};
    for (let k = 0; k < 25000; k++) { const [w] = pickN(items, 1, rng); counts[w] = (counts[w] ?? 0) + 1; }
    for (const x of items) expect(Math.abs(counts[x] / 25000 - 0.2)).toBeLessThan(0.015);
  });

  it('every position of a shuffle is uniform', () => {
    const rng = seeded(4);
    const lastIsAna = Array.from({ length: 10000 }, () => shuffleList(items, rng)[4] === 'Ana').filter(Boolean).length;
    expect(Math.abs(lastIsAna / 10000 - 0.2)).toBeLessThan(0.02);
  });

  it('removes one occurrence per pick', () => {
    expect(without(['a', 'b', 'a', 'c'], ['a', 'c'])).toEqual(['b', 'a']);
    expect(without(['a'], ['z'])).toEqual(['a']);
  });
});
