import {
  cityName, hmsStr, isDst, isoInZone, offsetMs, toDays, utcLabel, wallAt, type Resolved, type Wall,
} from '../date-difference/dates';

export interface Row { tz: string; city: string; ms: number; wall: Wall; offset: string; dst: boolean; dayShift: number; iso: string }

/** One instant shown in a zone, with the calendar-day shift relative to the source wall date. */
export function rowFor(tz: string, ms: number, source: Wall): Row {
  const wall = wallAt(tz, ms), off = offsetMs(tz, ms);
  return {
    tz, city: cityName(tz), ms, wall, offset: utcLabel(off), dst: isDst(tz, ms),
    dayShift: toDays(wall) - toDays(source), iso: isoInZone(ms, tz),
  };
}

/** Plain-language note when the source clock time falls in a DST gap or overlap. */
export function dstNote(tz: string, w: Wall, r: Resolved): string {
  const t = hmsStr(w, false);
  if (r.status === 'gap') {
    return `${t} does not exist in ${tz} that day: clocks jump forward over it. Using ${hmsStr(wallAt(tz, r.ms), false)} (${utcLabel(offsetMs(tz, r.ms))}), the same moment the clock would show if it had not jumped.`;
  }
  if (r.status === 'overlap') {
    return `${t} happens twice in ${tz} that day because clocks go back. Showing the first time (${utcLabel(offsetMs(tz, r.ms))}); the second is ${Math.round((r.alt! - r.ms) / 60_000)} minutes later (${utcLabel(offsetMs(tz, r.alt!))}).`;
  }
  return '';
}

export const shiftLabel = (n: number): string => (n === 0 ? '' : n === 1 ? '+1 day' : n === -1 ? '−1 day' : `${n > 0 ? '+' : '−'}${Math.abs(n)} days`);
