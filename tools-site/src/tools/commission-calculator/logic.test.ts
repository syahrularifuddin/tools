import { describe, expect, it } from 'vitest';
import { flat, tiered, validateTiers, validateSales, type Tier } from './logic';

const tiers: Tier[] = [{ upTo: 10_000_000, rate: 2 }, { upTo: 25_000_000, rate: 3 }, { upTo: NaN, rate: 5 }];

describe('flat commission', () => {
  it('5% of 12,345,678 = 617,283.9 → 617,284 rupiah', () => {
    expect(flat(12_345_678, 5, 0).commission).toBe(617_284);
  });
  it('cents: 7.5% of 1,234.56 = 92.592 → 92.59', () => {
    const r = flat(1234.56, 7.5, 2);
    expect(r.commission).toBe(92.59);
    expect(r.effective).toBeCloseTo(0.075, 4);
  });
  it('zero sales → zero, effective rate 0 (no divide by zero)', () => {
    expect(flat(0, 5, 0)).toMatchObject({ commission: 0, effective: 0 });
  });
});

describe('tiered commission', () => {
  it('marginal: 30M → 2% of 10M + 3% of 15M + 5% of 5M = 900,000', () => {
    const r = tiered(30_000_000, tiers, 'marginal', 0);
    expect(r.lines.map((l) => l.commission)).toEqual([200_000, 450_000, 250_000]);
    expect(r.commission).toBe(900_000);
    expect(r.effective).toBe(0.03);
  });
  it('whole: 30M lands in the top tier → 5% of everything', () => {
    expect(tiered(30_000_000, tiers, 'whole', 0).commission).toBe(1_500_000);
  });
  it('boundary: exactly on a limit stays in the lower tier', () => {
    expect(tiered(10_000_000, tiers, 'marginal', 0).commission).toBe(200_000);
    expect(tiered(10_000_000, tiers, 'whole', 0).commission).toBe(200_000);
    expect(tiered(25_000_000, tiers, 'whole', 0).commission).toBe(750_000);
  });
  it('boundary: one unit over the limit', () => {
    expect(tiered(10_000_001, tiers, 'marginal', 0).commission).toBe(200_000); // 3% of 1 rounds to 0
    expect(tiered(10_000_001, tiers, 'whole', 0).commission).toBe(300_000);
    expect(tiered(10_000_000.01, tiers, 'whole', 2).commission).toBe(300_000);
  });
  it('zero sales', () => {
    expect(tiered(0, tiers, 'marginal', 0).commission).toBe(0);
    expect(tiered(0, tiers, 'whole', 0).commission).toBe(0);
  });
  it('total is the sum of the rounded tier lines', () => {
    const r = tiered(123.45, [{ upTo: 33.33, rate: 1.5 }, { upTo: 77.77, rate: 2.5 }, { upTo: NaN, rate: 3.5 }], 'marginal', 2);
    const sum = r.lines.reduce((a, l) => a + Math.round(l.commission * 100), 0) / 100;
    expect(r.commission).toBe(sum);
  });
  it('single open tier is a flat rate', () => {
    expect(tiered(1000, [{ upTo: NaN, rate: 4 }], 'marginal', 0).commission).toBe(40);
  });
});

describe('validation', () => {
  it('tiers must rise and have rates', () => {
    expect(validateTiers([])).toMatch(/at least/);
    expect(validateTiers([{ upTo: 10, rate: 1 }, { upTo: 5, rate: 2 }, { upTo: NaN, rate: 3 }])).toMatch(/Tier 2.*above/);
    expect(validateTiers([{ upTo: NaN, rate: 1 }, { upTo: NaN, rate: 2 }])).toMatch(/Tier 1.*limit/);
    expect(validateTiers([{ upTo: 10, rate: 101 }, { upTo: NaN, rate: 2 }])).toMatch(/rate/);
    expect(validateTiers([{ upTo: 0, rate: 1 }, { upTo: NaN, rate: 2 }])).toMatch(/above zero/);
    expect(validateTiers(tiers)).toBeNull();
  });
  it('sales', () => {
    expect(validateSales(NaN)).toMatch(/sales/);
    expect(validateSales(-1)).toMatch(/between/);
    expect(validateSales(0)).toBeNull();
  });
});
