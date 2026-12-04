// Split a bill (with service charge, tax and tip) evenly or by shares, in integer minor units,
// so the per-person amounts always add up to the total exactly.
import { toMinor, fromMinor, splitMinor } from '../../lib/money';

export interface Input {
  /** One amount (a total) or several item prices; they are summed. */
  items: number[];
  /** Percent, e.g. 5 = 5 %. */
  servicePct: number;
  taxPct: number;
  /** Tax is charged on subtotal + service (the usual Indonesian restaurant bill). */
  taxOnService: boolean;
  /** Flat tip amount added at the end. */
  tip: number;
  /** One weight per person; all 1 = an even split. */
  weights: number[];
  digits: number;
}

export interface Result {
  subtotal: number;
  service: number;
  tax: number;
  tip: number;
  total: number;
  /** Amount per person, same order as the weights. */
  shares: number[];
  /** Minor units handed out one by one to balance rounding. */
  leftover: number;
}

export const MAX_PEOPLE = 200;
export const MAX_AMOUNT = 1e13;

export function validate(i: Input): string | null {
  if (!i.items.length) return 'Add at least one amount.';
  if (!i.items.every(Number.isFinite)) return 'Every amount needs a number.';
  if (![i.servicePct, i.taxPct, i.tip].every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.items.some((x) => x < 0) || i.servicePct < 0 || i.taxPct < 0 || i.tip < 0) return 'Values cannot be negative.';
  if (i.servicePct > 100 || i.taxPct > 100) return 'Percentages must be 100 % or less.';
  if (i.items.reduce((a, b) => a + b, 0) + i.tip > MAX_AMOUNT) return 'That bill is too large.';
  if (i.weights.length < 1 || i.weights.length > MAX_PEOPLE) return `Split among 1 to ${MAX_PEOPLE} people.`;
  if (!i.weights.every((w) => Number.isFinite(w) && w >= 0)) return 'Shares must be zero or more.';
  if (i.weights.every((w) => w === 0)) return 'At least one person needs a share above zero.';
  return null;
}

/**
 * Largest-remainder split: each part gets floor(total × w / W), then the units left over go one
 * each to the parts with the biggest fractional remainders (ties: earlier first).
 */
export function splitWeighted(total: number, weights: number[]): { parts: number[]; leftover: number } {
  if (weights.every((w) => w === weights[0])) {
    const parts = splitMinor(total, weights.length);
    return { parts, leftover: total - Math.trunc(total / weights.length) * weights.length };
  }
  const W = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / W);
  const parts = raw.map(Math.floor);
  const leftover = total - parts.reduce((a, b) => a + b, 0);
  const order = raw.map((x, k) => ({ k, frac: x - parts[k] })).sort((a, b) => b.frac - a.frac || a.k - b.k);
  for (let j = 0; j < leftover; j++) parts[order[j % order.length].k]++;
  return { parts, leftover };
}

export function splitBill(i: Input): Result {
  const d = i.digits;
  const subtotal = i.items.reduce((a, x) => a + toMinor(x, d), 0);
  const service = toMinor((subtotal * i.servicePct) / 100, 0);
  const tax = toMinor(((subtotal + (i.taxOnService ? service : 0)) * i.taxPct) / 100, 0);
  const tip = toMinor(i.tip, d);
  const total = subtotal + service + tax + tip;
  const { parts, leftover } = splitWeighted(total, i.weights);
  const m = (x: number) => fromMinor(x, d);
  return { subtotal: m(subtotal), service: m(service), tax: m(tax), tip: m(tip), total: m(total), shares: parts.map(m), leftover };
}
