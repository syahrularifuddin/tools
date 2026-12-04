import { describe, expect, it } from 'vitest';
import { electricity, validate, type Input } from './logic';

const base: Input = { devices: [{ watts: 1000, hoursPerDay: 5, qty: 1 }], price: 1000, daysPerMonth: 30 };

describe('electricity cost', () => {
  it('1 kW for 5 h a day = 5 kWh/day; at 1,000 per kWh 5,000/day, 150,000/month, 1.8M/year', () => {
    const r = electricity(base);
    expect(r.day).toEqual({ kwh: 5, cost: 5000 });
    expect(r.month).toEqual({ kwh: 150, cost: 150000 });
    expect(r.year).toEqual({ kwh: 1800, cost: 1800000 });
  });

  it('PLN tariff: 800 W AC, 8 h a day, 30 days at 1,444.70 = 192 kWh, Rp 277,382.40', () => {
    const r = electricity({ devices: [{ watts: 800, hoursPerDay: 8, qty: 1 }], price: 1444.7, daysPerMonth: 30 });
    expect(r.month.kwh).toBeCloseTo(192, 12);
    expect(r.month.cost).toBeCloseTo(277382.4, 6);
  });

  it('several devices add up and each gets a share', () => {
    const r = electricity({ ...base, devices: [{ watts: 100, hoursPerDay: 10, qty: 2 }, { watts: 1500, hoursPerDay: 2, qty: 1 }] });
    expect(r.day.kwh).toBeCloseTo(5, 12);
    expect(r.perDevice.map((d) => d.share)).toEqual([0.4, 0.6]);
    expect(r.perDevice[0].kwh + r.perDevice[1].kwh).toBeCloseTo(r.month.kwh, 12);
  });

  it('zero use', () => {
    const r = electricity({ ...base, devices: [{ watts: 0, hoursPerDay: 5, qty: 1 }] });
    expect(r.year.cost).toBe(0);
    expect(r.perDevice[0].share).toBe(0);
  });

  it('validates', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, devices: [] })).toMatch(/Add/);
    expect(validate({ ...base, devices: [{ watts: NaN, hoursPerDay: 1, qty: 1 }] })).toMatch(/power/);
    expect(validate({ ...base, devices: [{ watts: 1, hoursPerDay: 25, qty: 1 }] })).toMatch(/Hours/);
    expect(validate({ ...base, devices: [{ watts: 1, hoursPerDay: 1, qty: 1 }, { watts: -1, hoursPerDay: 1, qty: 1 }] })).toMatch(/^Device 2/);
    expect(validate({ ...base, devices: [{ watts: 1, hoursPerDay: 1, qty: 1.5 }] })).toMatch(/whole/);
    expect(validate({ ...base, price: -1 })).toMatch(/price/);
    expect(validate({ ...base, daysPerMonth: 40 })).toMatch(/Days/);
  });
});
