// Margin and markup. Margin is profit as a share of the selling price; markup is profit as a share of cost.
import { toMinor, fromMinor } from '../../lib/money';

export type Mode = 'price' | 'margin' | 'markup';
export interface Result {
  cost: number; price: number; profit: number;
  /** Fractions (0.4 = 40 %); null when undefined (price or cost of zero). */
  margin: number | null; markup: number | null;
}

export const MAX = 1e13;

export function validate(mode: Mode, cost: number, value: number): string | null {
  if (!Number.isFinite(cost)) return 'Enter the cost.';
  if (cost < 0 || cost > MAX) return 'The cost must be between 0 and 10 trillion.';
  if (!Number.isFinite(value)) return mode === 'price' ? 'Enter the selling price.' : `Enter the ${mode}.`;
  if (mode === 'price' && (value < 0 || value > MAX)) return 'The price must be between 0 and 10 trillion.';
  if (mode === 'margin' && value >= 100) return 'A margin must be below 100%: at 100% the price would be infinite.';
  if (mode === 'margin' && value < -1000) return 'Enter a margin above −1000%.';
  if (mode === 'markup' && (value < -100 || value > 1e6)) return 'Enter a markup from −100% to 1,000,000%.';
  return null;
}

/** cost and price → profit, margin and markup. Money is rounded to `digits` first. */
export function fromPrice(cost: number, price: number, digits: number): Result {
  const c = toMinor(cost, digits), p = toMinor(price, digits), pr = p - c;
  return {
    cost: fromMinor(c, digits), price: fromMinor(p, digits), profit: fromMinor(pr, digits) || 0,
    margin: p ? pr / p : null, markup: c ? pr / c : null,
  };
}

/** Price that gives a target margin: price = cost ÷ (1 − margin). */
export function priceForMargin(cost: number, marginPct: number, digits: number): Result {
  return fromPrice(cost, cost / (1 - marginPct / 100), digits);
}

/** Price from a markup on cost: price = cost × (1 + markup). */
export function priceForMarkup(cost: number, markupPct: number, digits: number): Result {
  return fromPrice(cost, cost * (1 + markupPct / 100), digits);
}

