import { dayOfYear, daysInYear, fromDays, isoWeek, toDays, weekday, type Ymd } from '../date-difference/dates';
import { isoWeekMonday, isoWeeksInYear } from '../date-difference/weeks';

export interface Info {
  iso: { year: number; week: number; day: number }; isoWeeks: number;
  dayOfYear: number; daysLeft: number; quarter: number; usWeek: number;
}

/**
 * Week facts for a date. ISO 8601: Monday start, week 1 holds the year's first Thursday, so
 * Jan 1–3 can belong to the previous ISO year and Dec 29–31 to the next.
 * US: Sunday start, week 1 is the week containing January 1 (partial weeks count).
 */
export function weekInfo(p: Ymd): Info {
  const iso = isoWeek(p), doy = dayOfYear(p);
  const jan1Dow = weekday(toDays({ y: p.y, m: 1, d: 1 }));
  return {
    iso, isoWeeks: isoWeeksInYear(iso.year), dayOfYear: doy, daysLeft: daysInYear(p.y) - doy,
    quarter: Math.ceil(p.m / 3), usWeek: Math.floor((doy - 1 + jan1Dow) / 7) + 1,
  };
}

/** Monday and Sunday of an ISO week, or an error if the week does not exist in that ISO year. */
export function weekRange(year: number, week: number): { from: Ymd; to: Ymd } | { error: string } {
  if (!Number.isInteger(year) || year < 1 || year > 9999) return { error: 'Enter a year from 1 to 9999' };
  const max = isoWeeksInYear(year);
  if (!Number.isInteger(week) || week < 1 || week > max) return { error: `${year} has weeks 1 to ${max}` };
  const mon = isoWeekMonday(year, week);
  return { from: fromDays(mon), to: fromDays(mon + 6) };
}
