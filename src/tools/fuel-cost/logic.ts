// Trip fuel cost. Everything is converted to kilometres and litres first.
import { toMinor, fromMinor, splitMinor } from '../../lib/money';

export const KM_PER_MI = 1.609344;
export const L_PER_USGAL = 3.785411784;
export const L_PER_UKGAL = 4.54609;

export type DistUnit = 'km' | 'mi';
export type EffUnit = 'l100' | 'kml' | 'mpgus' | 'mpguk';
export type PriceUnit = 'l' | 'usgal' | 'ukgal';

export interface Input {
  distance: number;
  distUnit: DistUnit;
  efficiency: number;
  effUnit: EffUnit;
  price: number;
  priceUnit: PriceUnit;
  roundTrip: boolean;
  people: number;
  digits: number;
}

export interface Result {
  km: number;
  litres: number;
  /** Total cost, rounded to the minor unit. */
  cost: number;
  /** Exact split, shares differ by at most one minor unit. */
  shares: number[];
  costPerKm: number;
  /** Litres per 100 km, for display in other units. */
  l100: number;
}

/** Litres per 100 km from any efficiency unit. */
export function toL100(value: number, unit: EffUnit): number {
  switch (unit) {
    case 'l100': return value;
    case 'kml': return 100 / value;
    case 'mpgus': return (100 * L_PER_USGAL) / (KM_PER_MI * value);
    case 'mpguk': return (100 * L_PER_UKGAL) / (KM_PER_MI * value);
  }
}

export const litresPer: Record<PriceUnit, number> = { l: 1, usgal: L_PER_USGAL, ukgal: L_PER_UKGAL };

export function validate(i: Input): string | null {
  if (![i.distance, i.efficiency, i.price, i.people].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.distance < 0) return 'The distance cannot be negative.';
  if (i.distance > 1e7) return 'That distance is too long.';
  if (i.efficiency <= 0) return 'Fuel efficiency must be more than zero.';
  if (i.price < 0) return 'The fuel price cannot be negative.';
  if (i.price > 1e9) return 'That fuel price is too high.';
  if (!Number.isInteger(i.people) || i.people < 1 || i.people > 100) return 'People must be a whole number from 1 to 100.';
  if (toL100(i.efficiency, i.effUnit) > 1e4) return 'That fuel efficiency is not realistic.';
  return null;
}

export function fuelCost(i: Input): Result {
  const km = i.distance * (i.distUnit === 'mi' ? KM_PER_MI : 1) * (i.roundTrip ? 2 : 1);
  const l100 = toL100(i.efficiency, i.effUnit);
  const litres = (km * l100) / 100;
  const costM = toMinor((litres * i.price) / litresPer[i.priceUnit], i.digits);
  return {
    km, litres, l100,
    cost: fromMinor(costM, i.digits),
    shares: splitMinor(costM, i.people).map((x) => fromMinor(x, i.digits)),
    costPerKm: km ? fromMinor(costM, i.digits) / km : 0,
  };
}
