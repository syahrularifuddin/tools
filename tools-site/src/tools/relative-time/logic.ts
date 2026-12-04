import { addMonths, diffCalendar, fromWallMs, wallAt, wallMs, zonedToUtc, type Ymdiff } from '../date-difference/dates';

export type RelUnit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

/** Best single unit for a difference (target − now, ms): rounded, like "3 days" or "2 months". */
export function bestUnit(diff: number): { value: number; unit: RelUnit } {
  const a = Math.abs(diff), sec = a / 1000, sgn = diff < 0 ? -1 : 1;
  const pick = (value: number, unit: RelUnit) => ({ value: sgn * Math.round(value), unit });
  if (sec < 45) return pick(sec, 'second');
  if (sec < 45 * 60) return pick(sec / 60, 'minute');
  if (sec < 22 * 3600) return pick(sec / 3600, 'hour');
  const days = sec / 86400;
  if (days < 6.5) return pick(days, 'day');
  if (days < 26) return pick(days / 7, 'week');
  if (days < 320) return pick(days / 30.436875, 'month');
  return pick(days / 365.2425, 'year');
}

/** "3 days ago", "in 2 months", "yesterday", "now". */
export function relative(diff: number, loc = 'en-US'): string {
  const { value, unit } = bestUnit(diff);
  return new Intl.RelativeTimeFormat(loc, { numeric: 'auto' }).format(value, unit);
}

/** Exact calendar breakdown between now and a target, read as wall clocks in `tz`. */
export function breakdown(nowMs: number, targetMs: number, tz: string): Ymdiff {
  return diffCalendar(wallAt(tz, nowMs), wallAt(tz, targetMs));
}

export type AddUnit = 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'years';
export const ADD_UNITS: AddUnit[] = ['seconds', 'minutes', 'hours', 'days', 'weeks', 'months', 'years'];

const LIMIT: Record<AddUnit, number> = { seconds: 1e13, minutes: 1e11, hours: 1e9, days: 1e8, weeks: 1e7, months: 3e6, years: 2e5 };

export function validate(amount: number, unit: AddUnit): string | null {
  if (!Number.isFinite(amount)) return 'Enter a number';
  if (!['seconds', 'minutes', 'hours'].includes(unit) && !Number.isInteger(amount)) return 'Use a whole number for days and longer';
  if (Math.abs(amount) > LIMIT[unit]) return 'That is too large for a date';
  return null;
}

/**
 * now ± amount. Seconds/minutes/hours are exact elapsed time; days and longer keep the same
 * clock time on the calendar in `tz` (so "+1 day" across a DST change is 23 or 25 hours),
 * and months/years clamp to the month end (Jan 31 + 1 month = Feb 28/29).
 */
export function shift(nowMs: number, amount: number, unit: AddUnit, tz: string): number {
  const fixed = { seconds: 1000, minutes: 60_000, hours: 3_600_000 } as Record<string, number>;
  if (fixed[unit]) return nowMs + Math.round(amount * fixed[unit]);
  const w = wallAt(tz, nowMs);
  let target;
  if (unit === 'days' || unit === 'weeks') {
    target = fromWallMs(wallMs(w) + Math.round(amount * (unit === 'weeks' ? 7 : 1)) * 86_400_000);
  } else {
    const p = addMonths(w, Math.round(amount * (unit === 'years' ? 12 : 1)));
    target = { ...w, ...p };
  }
  return zonedToUtc(tz, target).ms;
}
