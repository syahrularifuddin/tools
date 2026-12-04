import { describe, expect, it } from 'vitest';
import {
  fromDays, isDst, isLeap, isoInZone, isoWeek, isZone, offsetMs, parseWall, parseYmd, rfc2822, toDays, utcMs, wallAt, weekday, zonedToUtc, ymdStr, utcLabel,
} from './dates';
import { addMonths, diffCalendar } from './calendar';
import { addWorkdays, countWorkdays, isoWeekMonday, isoWeeksInYear } from './weeks';

const D = (s: string) => toDays(parseYmd(s)!);
const W = (s: string) => parseWall(s)!;

describe('civil dates', () => {
  it('leap years 2000 / 1900 / 2024 / 2023', () => {
    expect([isLeap(2000), isLeap(1900), isLeap(2024), isLeap(2023)]).toEqual([true, false, true, false]);
    expect(parseYmd('1900-02-29')).toBeNull();
    expect(parseYmd('2000-02-29')).toEqual({ y: 2000, m: 2, d: 29 });
    expect(parseYmd('2024-13-01')).toBeNull();
    expect(parseYmd('junk')).toBeNull();
  });

  it('day numbers round-trip, including before 1970 and year 0–99', () => {
    expect(D('1970-01-01')).toBe(0);
    expect(D('1969-12-31')).toBe(-1);
    expect(D('2000-03-01') - D('2000-02-28')).toBe(2);
    expect(D('1900-03-01') - D('1900-02-28')).toBe(1);
    for (const s of ['0050-06-15', '1600-02-29', '2026-12-31']) expect(ymdStr(fromDays(D(s)))).toBe(s);
  });

  it('weekdays', () => {
    expect(weekday(D('1970-01-01'))).toBe(4);
    expect(weekday(D('2024-02-29'))).toBe(4); // Thursday
    expect(weekday(D('1969-12-28'))).toBe(0); // Sunday
  });

  it('month addition clamps to month end', () => {
    expect(addMonths({ y: 2023, m: 1, d: 31 }, 1)).toEqual({ y: 2023, m: 2, d: 28 });
    expect(addMonths({ y: 2024, m: 1, d: 31 }, 1)).toEqual({ y: 2024, m: 2, d: 29 });
    expect(addMonths({ y: 2024, m: 2, d: 29 }, 12)).toEqual({ y: 2025, m: 2, d: 28 });
    expect(addMonths({ y: 2024, m: 3, d: 31 }, -1)).toEqual({ y: 2024, m: 2, d: 29 });
    expect(addMonths({ y: 2024, m: 1, d: 15 }, -13)).toEqual({ y: 2022, m: 12, d: 15 });
  });

  it('calendar difference', () => {
    expect(diffCalendar(W('2024-01-01'), W('2024-12-31'))).toMatchObject({ sign: 1, years: 0, months: 11, days: 30 });
    expect(diffCalendar(W('2023-01-31'), W('2023-02-28'))).toMatchObject({ months: 1, days: 0 });
    expect(diffCalendar(W('2023-01-31'), W('2023-03-01'))).toMatchObject({ months: 1, days: 1 });
    expect(diffCalendar(W('2024-03-01'), W('2023-01-01'))).toMatchObject({ sign: -1, years: 1, months: 2, days: 0 });
    expect(diffCalendar(W('2024-01-01T22:00'), W('2024-01-03T06:30'))).toMatchObject({ days: 1, h: 8, mi: 30 });
  });

  it('ISO weeks at year edges', () => {
    expect(isoWeek({ y: 2021, m: 1, d: 3 })).toEqual({ year: 2020, week: 53, day: 7 });
    expect(isoWeek({ y: 2021, m: 1, d: 4 })).toEqual({ year: 2021, week: 1, day: 1 });
    expect(isoWeek({ y: 2026, m: 12, d: 31 })).toEqual({ year: 2026, week: 53, day: 4 });
    expect(isoWeek({ y: 2024, m: 12, d: 30 })).toEqual({ year: 2025, week: 1, day: 1 });
    expect(isoWeek({ y: 2008, m: 12, d: 29 })).toEqual({ year: 2009, week: 1, day: 1 });
    expect(isoWeek({ y: 2010, m: 1, d: 3 })).toEqual({ year: 2009, week: 53, day: 7 });
    expect(ymdStr(fromDays(isoWeekMonday(2020, 53)))).toBe('2020-12-28');
    expect(ymdStr(fromDays(isoWeekMonday(2025, 1)))).toBe('2024-12-30');
    expect([isoWeeksInYear(2020), isoWeeksInYear(2021), isoWeeksInYear(2026)]).toEqual([53, 52, 53]);
  });

  it('working days', () => {
    expect(countWorkdays(D('2024-01-01'), D('2024-12-31') + 1)).toBe(262);
    expect(countWorkdays(D('2024-01-06'), D('2024-01-08'))).toBe(0); // Sat, Sun
    expect(countWorkdays(D('2024-01-01'), D('2024-01-08'), new Set([5, 6]))).toBe(5); // Fri–Sat weekend
    expect(countWorkdays(D('2024-01-01'), D('2024-01-08'), undefined, new Set([D('2024-01-01'), D('2024-01-06')]))).toBe(4);
    expect(ymdStr(fromDays(addWorkdays(D('2024-01-05'), 1)!))).toBe('2024-01-08'); // Fri + 1 = Mon
    expect(ymdStr(fromDays(addWorkdays(D('2024-01-08'), -1)!))).toBe('2024-01-05');
    expect(ymdStr(fromDays(addWorkdays(D('2024-01-06'), 1)!))).toBe('2024-01-08'); // Sat + 1 = Mon
    expect(addWorkdays(0, 3, new Set([0, 1, 2, 3, 4, 5, 6]))).toBeNull();
  });
});

describe('time zones', () => {
  it('validates zones', () => {
    expect(isZone('Asia/Jakarta')).toBe(true);
    expect(isZone('asia/jakarta')).toBe(true);
    expect(isZone('Mars/Base')).toBe(false);
    expect(isZone('')).toBe(false);
  });

  it('offsets and DST in New York and London', () => {
    expect(offsetMs('America/New_York', utcMs(2024, 1, 15))).toBe(-5 * 3_600_000);
    expect(offsetMs('America/New_York', utcMs(2024, 7, 15))).toBe(-4 * 3_600_000);
    expect(offsetMs('Asia/Kolkata', 0)).toBe(5.5 * 3_600_000);
    expect(isDst('Europe/London', utcMs(2024, 7, 1))).toBe(true);
    expect(isDst('Europe/London', utcMs(2024, 12, 1))).toBe(false);
    expect(isDst('Asia/Jakarta', utcMs(2024, 7, 1))).toBe(false);
    expect(isDst('Australia/Sydney', utcMs(2024, 1, 1))).toBe(true);
    expect(utcLabel(-5 * 3_600_000)).toBe('UTC−05:00');
  });

  it('wall time → instant, normal case', () => {
    expect(zonedToUtc('Asia/Jakarta', W('2024-03-10T14:30'))).toEqual({ ms: Date.parse('2024-03-10T07:30:00Z'), status: 'ok' });
  });

  it('New York spring-forward gap moves forward', () => {
    const r = zonedToUtc('America/New_York', W('2026-03-08T02:30'));
    expect(r.status).toBe('gap');
    expect(isoInZone(r.ms, 'America/New_York')).toBe('2026-03-08T03:30:00-04:00');
  });

  it('New York fall-back overlap picks the earlier', () => {
    const r = zonedToUtc('America/New_York', W('2026-11-01T01:30'));
    expect(r.status).toBe('overlap');
    expect(new Date(r.ms).toISOString()).toBe('2026-11-01T05:30:00.000Z');
    expect(new Date(r.alt!).toISOString()).toBe('2026-11-01T06:30:00.000Z');
  });

  it('London transitions', () => {
    expect(zonedToUtc('Europe/London', W('2024-03-31T01:30')).status).toBe('gap');
    const o = zonedToUtc('Europe/London', W('2024-10-27T01:30'));
    expect(o.status).toBe('overlap');
    expect(isoInZone(o.ms, 'Europe/London')).toBe('2024-10-27T01:30:00+01:00');
    expect(isoInZone(o.alt!, 'Europe/London')).toBe('2024-10-27T01:30:00+00:00');
  });

  it('formats before 1970 and RFC 2822', () => {
    expect(wallAt('UTC', -1)).toMatchObject({ y: 1969, m: 12, d: 31, h: 23, mi: 59, s: 59, ms: 999 });
    expect(rfc2822(Date.parse('2024-03-10T07:30:00Z'), 'Asia/Jakarta')).toBe('Sun, 10 Mar 2024 14:30:00 +0700');
  });
});
