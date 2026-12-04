// Revenue growth projection: revenue in period n = start × (1 + g)^(n − 1).
// Each period is rounded to the currency's smallest unit and the total is the sum of the rounded periods.
import { toMinor, fromMinor } from '../../lib/money';

export interface Input { start: number; growth: number; periods: number; digits: number }
export interface Row { n: number; revenue: number; change: number; cumulative: number }
export interface Result { rows: Row[]; last: number; total: number; multiple: number }

export const MAX_PERIODS = 240;

export function validate(i: Input): string | null {
  if (!Number.isFinite(i.start)) return 'Enter the starting revenue.';
  if (i.start < 0 || i.start > 1e13) return 'The starting revenue must be between 0 and 10 trillion.';
  if (!Number.isFinite(i.growth)) return 'Enter a growth rate.';
  if (i.growth < -100 || i.growth > 1000) return 'The growth rate must be between −100% and 1000%.';
  if (!Number.isInteger(i.periods) || i.periods < 1 || i.periods > MAX_PERIODS) return `Enter a whole number of periods from 1 to ${MAX_PERIODS}.`;
  if (i.start * (1 + i.growth / 100) ** (i.periods - 1) > 1e15) return 'The projection grows past 1 quadrillion; use fewer periods or a lower rate.';
  return null;
}

export function project(i: Input): Result {
  const g = 1 + i.growth / 100;
  let cum = 0, prev = 0;
  const rows: Row[] = [];
  for (let n = 1; n <= i.periods; n++) {
    const m = toMinor(i.start * g ** (n - 1), i.digits);
    cum += m;
    rows.push({ n, revenue: fromMinor(m, i.digits), change: n === 1 ? 0 : fromMinor(m - prev, i.digits), cumulative: fromMinor(cum, i.digits) });
    prev = m;
  }
  const last = rows[rows.length - 1].revenue;
  return { rows, last, total: rows[rows.length - 1].cumulative, multiple: i.start ? last / i.start : 0 };
}

/** Compound a per-period rate over k periods (monthly 2% → yearly 26.82%). Fractions in and out. */
export const compoundRate = (rate: number, k: number) => (1 + rate) ** k - 1;
