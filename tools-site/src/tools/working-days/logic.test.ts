import { describe, expect, it } from 'vitest';
import { holidayDays, mergeHolidays, parseHolidays, workingDays } from './logic';
import { fromDays, parseYmd, toDays, ymdStr } from '../date-difference/dates';
import { SAT_SUN, addWorkdays } from '../date-difference/weeks';

const P = (s: string) => parseYmd(s)!;

describe('working days', () => {
  it('January 2024 has 23 weekdays', () => {
    expect(workingDays(P('2024-01-01'), P('2024-01-31'), SAT_SUN, [], true)).toMatchObject({ working: 23, calendar: 31, weekendDays: 8 });
    expect(workingDays(P('2024-01-01'), P('2024-01-31'), SAT_SUN, [], false)).toMatchObject({ working: 22, calendar: 30 });
  });

  it('a whole leap year: 262 weekdays in 2024, 261 in 2023', () => {
    expect(workingDays(P('2024-01-01'), P('2024-12-31'), SAT_SUN, [], true).working).toBe(262);
    expect(workingDays(P('2023-01-01'), P('2023-12-31'), SAT_SUN, [], true).working).toBe(260);
  });

  it('holidays on weekdays count once; weekend holidays are ignored', () => {
    const hol = [
      { date: '2024-01-01', name: 'New Year' }, { date: '2024-01-01', name: 'Duplicate' },
      { date: '2024-01-06', name: 'Saturday holiday' }, { date: '2024-02-01', name: 'Outside' },
    ];
    const r = workingDays(P('2024-01-01'), P('2024-01-31'), SAT_SUN, hol, true);
    expect(r.working).toBe(22);
    expect(r.holidays.map((h) => h.name)).toEqual(['New Year']);
  });

  it('custom weekend (Friday–Saturday) and reversed dates', () => {
    expect(workingDays(P('2024-01-31'), P('2024-01-01'), new Set([5, 6]), [], true).working).toBe(23);
  });

  it('adds working days around holidays', () => {
    const days = holidayDays([{ date: '2024-12-25', name: 'Christmas' }, { date: '2024-12-26', name: 'Boxing Day' }]);
    expect(ymdStr(fromDays(addWorkdays(toDays(P('2024-12-24')), 1, SAT_SUN, days)!))).toBe('2024-12-27');
    expect(ymdStr(fromDays(addWorkdays(toDays(P('2024-12-24')), 2, SAT_SUN, days)!))).toBe('2024-12-30');
  });

  it('imports JSON, skipping bad rows', () => {
    const r = parseHolidays('[{"date":"2025-12-25","name":"Christmas"},{"date":"2025-02-30","name":"bad"},{"name":"no date"},7]');
    expect(r).toEqual({ list: [{ date: '2025-12-25', name: 'Christmas' }], skipped: 3 });
    expect(parseHolidays('{"holidays":[{"date":"2025-01-01"}]}')).toEqual({ list: [{ date: '2025-01-01', name: '' }], skipped: 0 });
    expect(parseHolidays('nope')).toHaveProperty('error');
    expect(parseHolidays('{"a":1}')).toHaveProperty('error');
  });

  it('merges and sorts', () => {
    expect(mergeHolidays([{ date: '2025-05-01', name: 'A' }], [{ date: '2025-01-01', name: 'B' }, { date: '2025-05-01', name: 'A' }]))
      .toEqual([{ date: '2025-01-01', name: 'B' }, { date: '2025-05-01', name: 'A' }]);
  });
});
