import { describe, expect, it } from 'vitest';
import { convert, familyById, families, belowAbsoluteZero } from './logic';
import { fmtSig } from '../../lib/num';

const c = (fam: string, from: string, to: string, v: number) => convert(familyById[fam], from, to, v);

describe('unit conversion', () => {
  it('length known answers', () => {
    expect(c('length', 'mi', 'km', 1)).toBe(1.609344);
    expect(c('length', 'in', 'cm', 1)).toBe(2.54);
    expect(c('length', 'ft', 'in', 1)).toBe(12);
    expect(c('length', 'km', 'm', 0.1 + 0.2)).toBe(300);
    expect(c('length', 'nmi', 'm', 1)).toBe(1852);
  });
  it('mass', () => {
    expect(c('mass', 'lb', 'kg', 1)).toBe(0.45359237);
    expect(c('mass', 'st', 'lb', 1)).toBe(14);
    expect(c('mass', 'kg', 'oz', 1)).toBeCloseTo(35.27396195, 8);
  });
  it('temperature', () => {
    expect(c('temperature', 'C', 'F', 100)).toBe(212);
    expect(c('temperature', 'F', 'C', -40)).toBe(-40);
    expect(c('temperature', 'C', 'K', 0)).toBe(273.15);
    expect(c('temperature', 'K', 'R', 0)).toBe(0);
    expect(c('temperature', 'C', 'R', 0)).toBe(491.67);
    expect(belowAbsoluteZero(familyById.temperature, 'K', -1)).toBe(true);
    expect(belowAbsoluteZero(familyById.temperature, 'C', -273.15)).toBe(false);
  });
  it('speed, area, volume', () => {
    expect(c('speed', 'kmh', 'ms', 36)).toBe(10);
    expect(c('speed', 'mph', 'kmh', 60)).toBeCloseTo(96.56064, 9);
    expect(c('area', 'ha', 'ac', 1)).toBeCloseTo(2.4710538147, 9);
    expect(c('area', 'ft2', 'm2', 1)).toBe(0.09290304);
    expect(c('volume', 'usgal', 'l', 1)).toBe(3.785411784);
    expect(c('volume', 'cup', 'usfloz', 1)).toBe(8);
    expect(c('volume', 'impgal', 'l', 1)).toBe(4.54609);
  });
  it('data: SI vs binary, bits vs bytes', () => {
    expect(c('data', 'GiB', 'B', 1)).toBe(1073741824);
    expect(c('data', 'GB', 'GiB', 1)).toBeCloseTo(0.9313225746, 9);
    expect(c('data', 'B', 'bit', 1)).toBe(8);
    expect(c('data', 'Mbit', 'MB', 100)).toBe(12.5);
  });
  it('pressure, energy, time', () => {
    expect(c('pressure', 'atm', 'Pa', 1)).toBe(101325);
    expect(c('pressure', 'psi', 'kPa', 1)).toBeCloseTo(6.894757293, 8);
    expect(c('energy', 'kWh', 'J', 1)).toBe(3.6e6);
    expect(c('energy', 'kcal', 'kJ', 1)).toBe(4.184);
    expect(c('time', 'd', 'h', 1)).toBe(24);
  });
  it('rejects junk and unknown units', () => {
    expect(c('length', 'm', 'km', NaN)).toBeNaN();
    expect(c('length', 'm', 'zz', 1)).toBeNaN();
  });
  it('round-trips every unit', () => {
    for (const f of families) for (const u of f.units) {
      const there = convert(f, u.id, f.units[0].id, 123.456);
      expect(convert(f, f.units[0].id, u.id, there)).toBeCloseTo(123.456, 6);
    }
  });
  it('unit ids are unique per family and defaults exist', () => {
    for (const f of families) {
      const ids = f.units.map((u) => u.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(f.defaultFrom);
      expect(ids).toContain(f.defaultTo);
    }
  });
});

describe('preset e2e expectations (default from/to, as the engine displays them)', () => {
  const shown = (fam: string, v: number) => { const f = familyById[fam]; return `${fmtSig(convert(f, f.defaultFrom, f.defaultTo, v), 12)} ${f.units.find((u) => u.id === f.defaultTo)!.symbol}`; };
  it.each([
    ['length', 10, '6.21371192237 mi'], ['mass', 10, '22.0462262185 lb'], ['temperature', 37, '98.6 °F'],
    ['speed', 100, '62.1371192237 mph'], ['area', 10, '107.639104167 ft²'], ['volume', 10, '2.64172052358 gal'],
    ['data', 500, '465.661287308 GiB'],
  ] as const)('%s %d', (fam, v, want) => expect(shown(fam, v)).toBe(want));
});
