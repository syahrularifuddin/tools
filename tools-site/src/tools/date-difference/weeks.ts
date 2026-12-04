// ISO week numbers and working-day counting, split from dates.ts so pages that only format dates don't load them.
import { isoWeek, isoWeekday, toDays, weekday } from './dates';

/** Day number (since 1970) of the Monday of ISO week `week` of ISO year `year`. */
export function isoWeekMonday(year: number, week: number): number {
  const jan4 = toDays({ y: year, m: 1, d: 4 });
  return jan4 - (isoWeekday(jan4) - 1) + (week - 1) * 7;
}
export const isoWeeksInYear = (year: number): number => isoWeek({ y: year, m: 12, d: 28 }).week;

/** Weekend as a set of weekday numbers (0 = Sunday). */
export type Weekend = ReadonlySet<number>;
export const SAT_SUN: Weekend = new Set([0, 6]);

/** Working days in [from, to) (day numbers), skipping weekend days and holiday day numbers. */
export function countWorkdays(from: number, to: number, weekend: Weekend = SAT_SUN, holidays: ReadonlySet<number> = new Set()): number {
  if (to <= from) return 0;
  const perWeek = 7 - weekend.size;
  const span = to - from, weeks = Math.floor(span / 7);
  let n = weeks * perWeek;
  for (let d = from + weeks * 7; d < to; d++) if (!weekend.has(weekday(d))) n++;
  for (const h of holidays) if (h >= from && h < to && !weekend.has(weekday(h))) n--;
  return n;
}

/**
 * Move `n` working days from `start` (negative = backwards). The start day itself is not counted,
 * so Friday + 1 = Monday. Returns null if no day of the week is a working day.
 */
export function addWorkdays(start: number, n: number, weekend: Weekend = SAT_SUN, holidays: ReadonlySet<number> = new Set()): number | null {
  if (weekend.size >= 7) return null;
  const step = n < 0 ? -1 : 1;
  let d = start, left = Math.abs(n);
  // ponytail: day-by-day walk; fine up to the 100 000-day cap the tools enforce.
  while (left > 0) { d += step; if (!weekend.has(weekday(d)) && !holidays.has(d)) left--; }
  return d;
}
