import { fromDays, toDays, type Ymd } from '../date-difference/dates';
import { addMonths } from '../date-difference/calendar';
import { addWorkdays } from '../date-difference/weeks';

export type Unit = 'days' | 'weeks' | 'months' | 'years' | 'business';
export const MAX_N = 100_000;

export function validate(n: number): string | null {
  if (!Number.isFinite(n)) return 'Enter a whole number';
  if (!Number.isInteger(n)) return 'Use a whole number';
  if (Math.abs(n) > MAX_N) return `Keep it within ±${MAX_N.toLocaleString('en-US')}`;
  return null;
}

/**
 * start + n units (n may be negative). Months and years keep the day number, clamped to the end
 * of the target month (Jan 31 + 1 month = Feb 28 or 29; Feb 29 + 1 year = Feb 28).
 * Business days skip Saturday and Sunday and do not count the start day (Friday + 1 = Monday).
 */
export function shiftDate(start: Ymd, n: number, unit: Unit): Ymd {
  switch (unit) {
    case 'days': return fromDays(toDays(start) + n);
    case 'weeks': return fromDays(toDays(start) + 7 * n);
    case 'months': return addMonths(start, n);
    case 'years': return addMonths(start, 12 * n);
    case 'business': return fromDays(addWorkdays(toDays(start), n)!);
  }
}

/** True when month/year arithmetic had to clamp the day (e.g. 31 → 30). */
export const clamped = (start: Ymd, result: Ymd, unit: Unit): boolean => (unit === 'months' || unit === 'years') && result.d !== start.d;
