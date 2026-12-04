import { cityName, isDst, offsetMs, utcLabel, wallAt, toDays, type Wall } from '../date-difference/dates';

export interface Clock { tz: string; city: string; wall: Wall; offset: string; diffHours: number; dayShift: number; isDay: boolean; dst: boolean }

/** A zone's clock at `now`, compared with the viewer's zone `local`. Daytime = 06:00–17:59. */
export function clock(tz: string, now: number, local: string): Clock {
  const wall = wallAt(tz, now), off = offsetMs(tz, now);
  return {
    tz, city: tz === 'UTC' ? 'UTC' : cityName(tz), wall, offset: utcLabel(off),
    diffHours: (off - offsetMs(local, now)) / 3_600_000,
    dayShift: toDays(wall) - toDays(wallAt(local, now)),
    isDay: wall.h >= 6 && wall.h < 18, dst: isDst(tz, now),
  };
}

/** Move item i by d places (−1 up, +1 down); returns a new array. */
export function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}
