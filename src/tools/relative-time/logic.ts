import { fromWallMs, toDays, wallAt, wallMs, zonedToUtc } from '../date-difference/dates';
import { addMonths, diffCalendar, type Ymdiff } from '../date-difference/calendar';

/**
 * Exact calendar breakdown between now and a target, read as wall clocks in `tz`. In the repeated
 * hour after a DST fall-back the wall clocks can run the other way from real time; then (always
 * under an hour apart) the real elapsed time is used, so "ago" / "from now" stays right.
 */
export function breakdown(nowMs: number, targetMs: number, tz: string): Ymdiff {
  const a = wallAt(tz, nowMs), b = wallAt(tz, targetMs);
  if (Math.sign(wallMs(b) - wallMs(a)) !== Math.sign(targetMs - nowMs)) return diffCalendar(wallAt('UTC', nowMs), wallAt('UTC', targetMs));
  return diffCalendar(a, b);
}

/** Calendar days from now's date to the target's date in `tz` (1 = tomorrow). */
export const calendarDays = (nowMs: number, targetMs: number, tz: string): number =>
  toDays(wallAt(tz, targetMs)) - toDays(wallAt(tz, nowMs));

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
