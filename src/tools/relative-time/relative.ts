// "3 days ago" wording, split from logic.ts so timestamp-converter can use it without the rest.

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

/**
 * "3 days ago", "in 2 months", "yesterday", "now". Pass `days`, the calendar-day difference in the
 * reader's zone, so day phrases follow the calendar ("tomorrow" is the next date, not "about 24 hours").
 */
export function relative(diff: number, loc = 'en-US', days?: number): string {
  const { value, unit } = bestUnit(diff);
  const v = unit === 'day' && days !== undefined && days * diff > 0 ? days : value; // direction always from diff
  return new Intl.RelativeTimeFormat(loc, { numeric: 'auto' }).format(v, unit);
}
