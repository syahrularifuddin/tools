// Tip and split in integer minor units so shares add up to the total exactly.
import { toMinor, fromMinor, splitMinor } from '../../lib/money';

export interface Input {
  bill: number;
  /** Percent (15 = 15 %). */
  tipPct: number;
  people: number;
  /** Round each share up to a multiple of this amount; 0 = exact split. */
  roundStep: number;
  digits: number;
}

export interface Result {
  tip: number;
  total: number;
  /** Exact split: shares differ by at most one minor unit. */
  shares: number[];
  /** Largest and smallest share, for display. */
  high: number;
  low: number;
  /** How many people pay the larger share. */
  highCount: number;
  rounded: null | { each: number; collected: number; tip: number; tipPct: number };
}

export const MAX_PEOPLE = 1000;
export const MAX_AMOUNT = 1e13;

export function validate(i: Input): string | null {
  if (![i.bill, i.tipPct, i.people, i.roundStep].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.bill < 0 || i.tipPct < 0 || i.roundStep < 0) return 'Values cannot be negative.';
  if (i.bill > MAX_AMOUNT) return 'That bill is too large.';
  if (i.tipPct > 1000) return 'That tip percentage is too high.';
  if (!Number.isInteger(i.people) || i.people < 1 || i.people > MAX_PEOPLE) return `People must be a whole number from 1 to ${MAX_PEOPLE}.`;
  if (i.roundStep > MAX_AMOUNT) return 'That rounding step is too large.';
  return null;
}

export function tip(i: Input): Result {
  const d = i.digits;
  const bill = toMinor(i.bill, d);
  const tipM = toMinor((bill * i.tipPct) / 100, 0);
  const total = bill + tipM;
  const parts = splitMinor(total, i.people);
  const high = parts[0], low = parts[parts.length - 1];
  const m = (x: number) => fromMinor(x, d);
  let rounded: Result['rounded'] = null;
  const step = toMinor(i.roundStep, d);
  if (step > 0) {
    const each = Math.ceil(high / step) * step;
    const collected = each * i.people;
    rounded = { each: m(each), collected: m(collected), tip: m(collected - bill), tipPct: bill ? (collected - bill) / bill : 0 };
  }
  return {
    tip: m(tipM), total: m(total), shares: parts.map(m), high: m(high), low: m(low),
    highCount: parts.filter((p) => p === high).length, rounded,
  };
}
