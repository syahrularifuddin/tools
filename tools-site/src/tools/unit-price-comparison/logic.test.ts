import { describe, expect, it } from 'vitest';
import { compare, itemError } from './logic';

describe('unit price comparison', () => {
  it('1 kg for 20,000 beats 500 g for 11,000 (10 % more per kg)', () => {
    const c = compare([{ price: 11000, qty: 500, unit: 'g' }, { price: 20000, qty: 1, unit: 'kg' }]);
    expect(c.dim).toBe('mass');
    expect(c.rows[1]).toMatchObject({ status: 'ok', rank: 1, best: true, more: 0 });
    expect(c.rows[0]).toMatchObject({ status: 'ok', rank: 2, best: false });
    if (c.rows[0].status === 'ok') {
      expect(c.rows[0].perBase * 1000).toBeCloseTo(22000, 9);
      expect(c.rows[0].more).toBeCloseTo(0.1, 12);
    }
  });

  it('16 oz equals 1 lb; equal unit prices share the best rank', () => {
    const c = compare([{ price: 4, qty: 16, unit: 'oz' }, { price: 4, qty: 1, unit: 'lb' }, { price: 5, qty: 1, unit: 'lb' }]);
    expect(c.rows.map((r) => (r.status === 'ok' ? r.rank : 0))).toEqual([1, 1, 3]);
    expect(c.rows.filter((r) => r.status === 'ok' && r.best)).toHaveLength(2);
  });

  it('litres vs millilitres vs US fl oz', () => {
    const c = compare([{ price: 30000, qty: 1.5, unit: 'l' }, { price: 9000, qty: 330, unit: 'ml' }, { price: 20000, qty: 33.814, unit: 'floz' }]);
    expect(c.rows.map((r) => (r.status === 'ok' ? r.rank : 0))).toEqual([1, 3, 2]); // 20,000 per L, 27,273 per L, a hair over 20,000 per L
    if (c.rows[2].status === 'ok') expect(c.rows[2].perBase * 1000).toBeCloseTo(20000, 0); // 33.814 fl oz ≈ 1 L
  });

  it('items in another kind of unit and incomplete rows are set aside', () => {
    const c = compare([{ price: NaN, qty: 1, unit: 'kg' }, { price: 10, qty: 1, unit: 'l' }, { price: 10, qty: 2, unit: 'kg' }, { price: 3, qty: 0, unit: 'g' }]);
    expect(c.dim).toBe('volume');
    expect(c.rows.map((r) => r.status)).toEqual(['invalid', 'ok', 'other-dim', 'invalid']);
    expect(c.count).toBe(1);
  });

  it('free items are best; nothing valid gives no dimension', () => {
    const c = compare([{ price: 0, qty: 1, unit: 'piece' }, { price: 5, qty: 2, unit: 'piece' }]);
    expect(c.rows[0]).toMatchObject({ best: true });
    expect(c.rows[1]).toMatchObject({ more: Infinity });
    expect(compare([]).dim).toBeNull();
  });

  it('item errors', () => {
    expect(itemError({ price: 1, qty: 1, unit: 'g' })).toBe('');
    expect(itemError({ price: -1, qty: 1, unit: 'g' })).toMatch(/negative/);
    expect(itemError({ price: 1, qty: 0, unit: 'g' })).toMatch(/more than zero/);
    expect(itemError({ price: 1, qty: 1, unit: 'stone' })).toMatch(/unit/);
  });
});
