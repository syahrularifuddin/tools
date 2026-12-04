// Sales commission: a flat rate, or tiers. Amounts are worked in integer minor units and each tier's
// commission is rounded half away from zero, so the total is the sum of the tier lines shown.
import { toMinor, fromMinor } from '../../lib/money';

export type Method = 'marginal' | 'whole';
/** A tier covers sales above the previous tier's limit up to and including `upTo` (Infinity for the last). */
export interface Tier { upTo: number; rate: number }
export interface TierLine { from: number; to: number; rate: number; base: number; commission: number }
export interface Result { lines: TierLine[]; commission: number; effective: number }

export const MAX = 1e13;

export function validateSales(sales: number): string | null {
  if (!Number.isFinite(sales)) return 'Enter the sales amount.';
  if (sales < 0 || sales > MAX) return 'Sales must be between 0 and 10 trillion.';
  return null;
}

export function validateTiers(tiers: Tier[]): string | null {
  if (!tiers.length) return 'Add at least one tier.';
  let prev = 0;
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    if (!Number.isFinite(t.rate) || t.rate < 0 || t.rate > 100) return `Tier ${i + 1}: enter a rate from 0 to 100%.`;
    if (i === tiers.length - 1) break; // the last tier is open-ended
    if (!Number.isFinite(t.upTo)) return `Tier ${i + 1}: enter an upper limit.`;
    if (t.upTo <= prev) return `Tier ${i + 1}: the upper limit must be above ${i ? 'the previous tier’s' : 'zero'}.`;
    prev = t.upTo;
  }
  return null;
}

/** Flat commission: sales × rate. */
export function flat(sales: number, ratePct: number, digits: number): Result {
  const c = toMinor((toMinor(sales, digits) * ratePct) / 100, 0);
  const commission = fromMinor(c, digits);
  return { lines: [{ from: 0, to: Infinity, rate: ratePct, base: sales, commission }], commission, effective: sales ? commission / sales : 0 };
}

/**
 * Tiered commission.
 * marginal: each slice of sales earns its own tier's rate (like tax brackets).
 * whole: the entire sale earns the rate of the tier it lands in (sales exactly on a limit stay in the lower tier).
 */
export function tiered(sales: number, tiers: Tier[], method: Method, digits: number): Result {
  const s = toMinor(sales, digits);
  const lines: TierLine[] = [];
  let lo = 0, total = 0;
  for (let i = 0; i < tiers.length; i++) {
    const last = i === tiers.length - 1;
    const hi = last ? Infinity : toMinor(tiers[i].upTo, digits);
    if (method === 'marginal') {
      const base = Math.max(0, Math.min(s, hi) - lo);
      const c = toMinor((base * tiers[i].rate) / 100, 0);
      total += c;
      lines.push({ from: fromMinor(lo, digits), to: last ? Infinity : fromMinor(hi, digits), rate: tiers[i].rate, base: fromMinor(base, digits), commission: fromMinor(c, digits) });
    } else if (s <= hi) {
      total = toMinor((s * tiers[i].rate) / 100, 0);
      lines.push({ from: fromMinor(lo, digits), to: last ? Infinity : fromMinor(hi, digits), rate: tiers[i].rate, base: sales, commission: fromMinor(total, digits) });
      break;
    }
    lo = hi;
  }
  const commission = fromMinor(total, digits);
  return { lines, commission, effective: sales ? commission / sales : 0 };
}
