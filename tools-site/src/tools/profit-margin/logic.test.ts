import { describe, expect, it } from 'vitest';
import { fromPrice, priceForMargin, priceForMarkup, validate } from './logic';

describe('profit margin and markup', () => {
  it('cost 60, price 100: profit 40, margin 40%, markup 66.67%', () => {
    const r = fromPrice(60, 100, 2);
    expect(r.profit).toBe(40);
    expect(r.margin).toBe(0.4);
    expect(r.markup).toBeCloseTo(2 / 3, 12);
  });
  it('target margin 40% on cost 60 → price 100', () => {
    expect(priceForMargin(60, 40, 2).price).toBe(100);
    expect(priceForMargin(650000, 35, 0).price).toBe(1000000);
  });
  it('markup 50% on cost 60 → price 90, margin 33.33%', () => {
    const r = priceForMarkup(60, 50, 2);
    expect(r.price).toBe(90);
    expect(r.margin).toBeCloseTo(1 / 3, 12);
  });
  it('rounds the price to the currency, no float noise', () => {
    expect(priceForMarkup(0.1, 200, 2).price).toBe(0.3);
    expect(priceForMargin(10, 33, 2).price).toBe(14.93); // 10 / 0.67 = 14.925…
  });
  it('loss: price below cost gives a negative margin', () => {
    const r = fromPrice(120, 100, 0);
    expect(r.profit).toBe(-20);
    expect(r.margin).toBe(-0.2);
  });
  it('zero price or zero cost: the ratio is undefined, not Infinity', () => {
    expect(fromPrice(50, 0, 0).margin).toBeNull();
    expect(fromPrice(0, 50, 0).markup).toBeNull();
    expect(fromPrice(0, 50, 0).margin).toBe(1);
  });
  it('validation', () => {
    expect(validate('margin', 10, 100)).toMatch(/below 100/);
    expect(validate('markup', 10, -101)).toMatch(/markup/);
    expect(validate('price', NaN, 1)).toMatch(/cost/);
    expect(validate('price', -1, 1)).toMatch(/cost/);
    expect(validate('price', 1, NaN)).toMatch(/price/);
    expect(validate('markup', 10, 25)).toBeNull();
  });
});
