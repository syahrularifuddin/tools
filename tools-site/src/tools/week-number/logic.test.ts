import { describe, expect, it } from 'vitest';
import { weekInfo, weekRange } from './logic';
import { parseYmd, ymdStr } from '../date-difference/dates';

const info = (s: string) => weekInfo(parseYmd(s)!);
const range = (y: number, w: number) => {
  const r = weekRange(y, w);
  return 'error' in r ? r.error : `${ymdStr(r.from)}..${ymdStr(r.to)}`;
};

describe('week number', () => {
  it('ISO edges at the start of the year', () => {
    expect(info('2021-01-03').iso).toEqual({ year: 2020, week: 53, day: 7 });
    expect(info('2021-01-04').iso).toEqual({ year: 2021, week: 1, day: 1 });
    expect(info('2016-01-01').iso).toEqual({ year: 2015, week: 53, day: 5 });
    expect(info('2023-01-01').iso).toEqual({ year: 2022, week: 52, day: 7 });
  });

  it('ISO edges at the end of the year', () => {
    expect(info('2026-12-31').iso).toEqual({ year: 2026, week: 53, day: 4 });
    expect(info('2025-12-29').iso).toEqual({ year: 2026, week: 1, day: 1 });
    expect(info('2019-12-31').iso).toEqual({ year: 2020, week: 1, day: 2 });
    expect(info('2026-12-31').isoWeeks).toBe(53);
  });

  it('day of year, days left and quarter (leap years 2000/2024, not 1900)', () => {
    expect(info('2024-12-31')).toMatchObject({ dayOfYear: 366, daysLeft: 0, quarter: 4 });
    expect(info('2000-03-01')).toMatchObject({ dayOfYear: 61, daysLeft: 305, quarter: 1 });
    expect(info('1900-03-01')).toMatchObject({ dayOfYear: 60, daysLeft: 305 });
    expect(info('2024-07-01').quarter).toBe(3);
  });

  it('US week numbers (Sunday start, Jan 1 in week 1)', () => {
    expect(info('2021-01-03').usWeek).toBe(2); // Jan 1 2021 is Friday; Sunday Jan 3 starts week 2
    expect(info('2021-01-02').usWeek).toBe(1);
    expect(info('2024-12-31').usWeek).toBe(53);
    expect(info('2023-01-01').usWeek).toBe(1);
  });

  it('week → date range', () => {
    expect(range(2020, 53)).toBe('2020-12-28..2021-01-03');
    expect(range(2026, 1)).toBe('2025-12-29..2026-01-04');
    expect(range(2024, 10)).toBe('2024-03-04..2024-03-10');
    expect(range(2021, 53)).toBe('2021 has weeks 1 to 52');
    expect(range(2024, 0)).toMatch(/weeks 1 to 52/);
    expect(range(NaN, 1)).toMatch(/year/);
  });
});
