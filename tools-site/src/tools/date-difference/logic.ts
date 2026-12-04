import { fromDays, toDays, wallMs, zonedToUtc, type Wall } from './dates';
import { diffCalendar, type Ymdiff } from './calendar';
import { countWorkdays } from './weeks';

export interface Input { a: Wall; b: Wall; includeEnd: boolean; withTime: boolean; tz: string }
export interface Result {
  sign: 1 | -1; cal: Ymdiff; totalDays: number; weeks: number; weekDays: number; businessDays: number;
  /** Elapsed real hours (DST-aware when times are used) */
  hours: number; minutes: number; dstShiftMin: number;
}

/**
 * Difference between two dates (and optional times). Days are calendar days, never 24-hour blocks,
 * so DST cannot make a day disappear. "Include end date" counts the last day too (adds one day).
 * With times, hours are real elapsed hours in `tz`, which differ from clock hours across DST.
 */
export function difference({ a, b, includeEnd, withTime, tz }: Input): Result {
  if (!withTime) {
    a = { ...a, h: 0, mi: 0, s: 0, ms: 0 };
    b = { ...b, h: 0, mi: 0, s: 0, ms: 0 };
  }
  const sign: 1 | -1 = wallMs(b) < wallMs(a) ? -1 : 1;
  const [lo, hi] = sign === 1 ? [a, b] : [b, a];
  const extra = includeEnd && !withTime ? 1 : 0;
  const hiAdj: Wall = { ...hi, ...fromDays(toDays(hi) + extra) };
  const cal = diffCalendar(lo, hiAdj);
  const totalDays = toDays(hiAdj) - toDays(lo) - (withTime && (hi.h * 60 + hi.mi) < (lo.h * 60 + lo.mi) ? 1 : 0);
  const wallMin = Math.round((wallMs(hiAdj) - wallMs(lo)) / 60_000);
  const realMin = withTime ? Math.round((zonedToUtc(tz, hi).ms - zonedToUtc(tz, lo).ms) / 60_000) : wallMin;
  return {
    sign, cal, totalDays, weeks: Math.floor(totalDays / 7), weekDays: totalDays % 7,
    businessDays: countWorkdays(toDays(lo), toDays(hiAdj)),
    hours: realMin / 60, minutes: realMin, dstShiftMin: realMin - wallMin,
  };
}

