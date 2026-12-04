import { describe, expect, it } from 'vitest';
import { fuelCost, toL100, validate, type Input } from './logic';

const base: Input = { distance: 150, distUnit: 'km', efficiency: 7, effUnit: 'l100', price: 10000, priceUnit: 'l', roundTrip: false, people: 1, digits: 0 };

describe('fuel cost', () => {
  it('150 km at 7 L/100 km, Rp 10,000/L = 10.5 L, Rp 105,000', () => {
    const r = fuelCost(base);
    expect(r.litres).toBeCloseTo(10.5, 12);
    expect(r.cost).toBe(105000);
    expect(r.costPerKm).toBe(700);
  });

  it('round trip doubles it and splits exactly', () => {
    const r = fuelCost({ ...base, roundTrip: true, people: 4 });
    expect(r.cost).toBe(210000);
    expect(r.shares).toEqual([52500, 52500, 52500, 52500]);
    const odd = fuelCost({ ...base, people: 3, price: 10001 });
    expect(odd.shares.reduce((a, b) => a + b, 0)).toBe(odd.cost);
  });

  it('efficiency conversions (known values)', () => {
    expect(toL100(20, 'kml')).toBe(5);
    expect(toL100(30, 'mpgus')).toBeCloseTo(7.84049, 5); // 235.215 / 30
    expect(toL100(30, 'mpguk')).toBeCloseTo(9.41603, 5); // 282.481 / 30
  });

  it('US units: 100 miles at 25 mpg, $3.50/gal = 4 gal, $14.00', () => {
    const r = fuelCost({ ...base, distance: 100, distUnit: 'mi', efficiency: 25, effUnit: 'mpgus', price: 3.5, priceUnit: 'usgal', digits: 2 });
    expect(r.litres / 3.785411784).toBeCloseTo(4, 12);
    expect(r.cost).toBe(14);
  });

  it('UK: 100 miles at 50 mpg, £6.82 per UK gallon = 2 gal, £13.64', () => {
    const r = fuelCost({ ...base, distance: 100, distUnit: 'mi', efficiency: 50, effUnit: 'mpguk', price: 6.82, priceUnit: 'ukgal', digits: 2 });
    expect(r.cost).toBe(13.64);
  });

  it('zero distance costs nothing', () => {
    expect(fuelCost({ ...base, distance: 0 })).toMatchObject({ cost: 0, costPerKm: 0 });
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, distance: NaN })).toMatch(/number/);
    expect(validate({ ...base, distance: -1 })).toMatch(/negative/);
    expect(validate({ ...base, efficiency: 0 })).toMatch(/efficiency/);
    expect(validate({ ...base, efficiency: 0.001, effUnit: 'kml' })).toMatch(/realistic/);
    expect(validate({ ...base, price: -1 })).toMatch(/price/);
    expect(validate({ ...base, people: 0 })).toMatch(/People/);
    expect(validate({ ...base, people: 1.5 })).toMatch(/People/);
  });
});
