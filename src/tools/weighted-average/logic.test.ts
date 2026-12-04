import { describe, expect, it } from 'vitest';
import { weighted } from './logic';

describe('weighted average', () => {
  it('grade example: 90×30% + 80×30% + 70×40% = 79', () => {
    const r = weighted([{ v: 90, w: 30 }, { v: 80, w: 30 }, { v: 70, w: 40 }]);
    expect(r).toMatchObject({ mean: 79, sumW: 100, sumVW: 7900 });
    expect('shares' in r && r.shares).toEqual([27, 24, 28]);
  });
  it('weights need not add to 100', () => {
    expect(weighted([{ v: 2, w: 1 }, { v: 5, w: 2 }])).toMatchObject({ mean: 4, sumW: 3 });
  });
  it('decimals without noise', () => {
    expect(weighted([{ v: 0.1, w: 1 }, { v: 0.2, w: 1 }])).toMatchObject({ mean: 0.15 });
  });
  it('zero weight row is ignored in effect', () => {
    expect(weighted([{ v: 100, w: 0 }, { v: 50, w: 1 }])).toMatchObject({ mean: 50 });
  });
  it('errors', () => {
    expect(weighted([])).toHaveProperty('error');
    expect(weighted([{ v: NaN, w: 1 }])).toMatchObject({ error: expect.stringMatching(/Row 1/) });
    expect(weighted([{ v: 1, w: -1 }, { v: 1, w: 2 }])).toHaveProperty('error');
    expect(weighted([{ v: 1, w: 0 }])).toHaveProperty('error');
    expect(weighted([{ v: 1e308, w: 1e308 }])).toHaveProperty('error');
  });
});
