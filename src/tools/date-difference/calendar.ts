// Calendar (years/months/days) arithmetic, split from dates.ts so pages that only format dates don't load it.
import { DAY, daysInMonth, plural, utcMs, wallMs, type Wall, type Ymd } from './dates';

/** Add calendar months; the day is clamped to the end of the month (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(p: Ymd, n: number): Ymd {
  const total = p.y * 12 + (p.m - 1) + n;
  const y = Math.floor(total / 12), m = total - y * 12 + 1;
  return { y, m, d: Math.min(p.d, daysInMonth(y, m)) };
}

export interface Ymdiff { sign: 1 | -1; years: number; months: number; days: number; h: number; mi: number; s: number; ms: number }

/**
 * Calendar difference a → b as years, months, days (+ time when given): the most whole months
 * such that a + months (clamped) ≤ b, then the remainder. Wall-clock based, so DST is ignored.
 */
export function diffCalendar(a: Wall, b: Wall): Ymdiff {
  let sign: 1 | -1 = 1;
  if (wallMs(b) < wallMs(a)) { [a, b] = [b, a]; sign = -1; }
  const at = (months: number) => { const p = addMonths(a, months); return utcMs(p.y, p.m, p.d, a.h, a.mi, a.s, a.ms); };
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  const bm = wallMs(b);
  while (months > 0 && at(months) > bm) months--;
  let rest = bm - at(months);
  const days = Math.floor(rest / DAY); rest -= days * DAY;
  const h = Math.floor(rest / 3_600_000); rest -= h * 3_600_000;
  const mi = Math.floor(rest / 60_000); rest -= mi * 60_000;
  const s = Math.floor(rest / 1000);
  return { sign, years: Math.floor(months / 12), months: months % 12, days, h, mi, s, ms: rest - s * 1000 };
}

/** "2 years, 3 months, 4 days" (time parts added when non-zero and `time` is set). */
export function ymdText(c: Ymdiff, time = false): string {
  const parts = [plural(c.years, 'year'), plural(c.months, 'month'), plural(c.days, 'day')];
  if (time) parts.push(plural(c.h, 'hour'), plural(c.mi, 'minute'));
  return parts.join(', ');
}
