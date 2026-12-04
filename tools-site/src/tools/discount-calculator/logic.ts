// Stacked discounts in integer minor units: each discount applies to the price left by the previous one.
import { toMinor, fromMinor } from '../../lib/money';

export type Kind = 'pct' | 'amount';
export interface Discount { kind: Kind; /** Percent (20 = 20 %) or an amount off. */ value: number }
export interface Step { before: number; off: number; after: number }
export interface Result { price: number; final: number; saved: number; /** saved ÷ price, as a fraction. */ effective: number; steps: Step[] }

export const MAX_PRICE = 1e13;

export function validate(price: number, discounts: Discount[]): string | null {
  if (!Number.isFinite(price)) return 'Enter the price.';
  if (price < 0) return 'The price cannot be negative.';
  if (price > MAX_PRICE) return 'That price is too large.';
  for (const [i, d] of discounts.entries()) {
    if (!Number.isFinite(d.value)) return `Discount ${i + 1} needs a number.`;
    if (d.value < 0) return `Discount ${i + 1} cannot be negative.`;
    if (d.kind === 'pct' && d.value > 100) return `Discount ${i + 1} cannot be more than 100 %.`;
  }
  return null;
}

/** Apply discounts in order. Each step is rounded to the nearest minor unit; an amount off never goes below zero. */
export function applyDiscounts(price: number, discounts: Discount[], digits: number): Result {
  const start = toMinor(price, digits);
  let cur = start;
  const steps: Step[] = [];
  for (const d of discounts) {
    const off = Math.min(cur, d.kind === 'pct' ? toMinor((cur * d.value) / 100, 0) : toMinor(d.value, digits));
    steps.push({ before: fromMinor(cur, digits), off: fromMinor(off, digits), after: fromMinor(cur - off, digits) });
    cur -= off;
  }
  const m = (x: number) => fromMinor(x, digits);
  return { price: m(start), final: m(cur), saved: m(start - cur), effective: start ? (start - cur) / start : 0, steps };
}
