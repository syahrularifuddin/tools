import { describe, expect, it } from 'vitest';
import { flip, notation, parseDice, roll, stats, type Dice } from './logic';
import { seeded } from '../random-number/test-rng';

const ok = (s: string) => parseDice(s) as Dice;

describe('dice notation', () => {
  it('parses common forms', () => {
    expect(ok('3d6+2')).toEqual({ terms: [{ sign: 1, count: 3, sides: 6 }], mod: 2 });
    expect(ok('d20')).toEqual({ terms: [{ sign: 1, count: 1, sides: 20 }], mod: 0 });
    expect(ok(' 2D8 + 1d4 − 1 ')).toEqual({ terms: [{ sign: 1, count: 2, sides: 8 }, { sign: 1, count: 1, sides: 4 }], mod: -1 });
    expect(ok('d%').terms[0].sides).toBe(100);
    expect(ok('1d6-1d4').terms[1].sign).toBe(-1);
  });

  it('rejects junk and limits', () => {
    for (const bad of ['', 'abc', '3d', '2d6+', 'd1', '0d6', '101d6', '1d1001', '5', '2d6*2']) {
      expect('error' in parseDice(bad), bad).toBe(true);
    }
  });

  it('range and average: 3d6+2 is 5–20, mean 12.5', () => {
    expect(stats(ok('3d6+2'))).toEqual({ min: 5, max: 20, mean: 12.5 });
    expect(stats(ok('1d6-1d4'))).toEqual({ min: -3, max: 5, mean: 1 });
    expect(notation(ok('d20 + 3d6 - 2'))).toBe('1d20+3d6-2');
  });

  it('rolls stay in range and add up', () => {
    const d = ok('3d6+2'), rng = seeded(1);
    for (let k = 0; k < 2000; k++) {
      const r = roll(d, rng);
      expect(r.terms[0].rolls).toHaveLength(3);
      expect(r.terms[0].rolls.every((x) => x >= 1 && x <= 6)).toBe(true);
      expect(r.total).toBe(r.terms[0].rolls.reduce((a, b) => a + b, 0) + 2);
    }
    expect(roll(d, seeded(9))).toEqual(roll(d, seeded(9)));
  });

  it('a d20 is uniform and 2d6 peaks at 7', () => {
    const faces = new Array(20).fill(0);
    for (const x of roll(ok('100d20'), seeded(2)).terms[0].rolls) faces[x - 1]++;
    const rng = seeded(3), d = ok('1d20'), sums = new Array(13).fill(0);
    for (let k = 0; k < 40000; k++) faces[roll(d, rng).total - 1]++;
    for (const c of faces) expect(Math.abs(c - 2005)).toBeLessThan(200);
    const two = ok('2d6');
    for (let k = 0; k < 36000; k++) sums[roll(two, rng).total]++;
    expect(Math.abs(sums[7] - 6000)).toBeLessThan(300);
    expect(Math.abs(sums[2] - 1000)).toBeLessThan(150);
  });

  it('coins are fair', () => {
    const heads = flip(20000, seeded(5)).filter(Boolean).length;
    expect(Math.abs(heads - 10000)).toBeLessThan(300);
    expect(flip(0)).toEqual([]);
  });
});
