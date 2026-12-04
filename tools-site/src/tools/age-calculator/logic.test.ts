import { describe, expect, it } from 'vitest';
import { age, type Age } from './logic';
import { parseYmd, ymdStr } from '../date-difference/dates';

const run = (b: string, a: string) => {
  const r = age(parseYmd(b)!, parseYmd(a)!);
  if ('error' in r) throw new Error(r.error);
  return r as Age;
};

describe('age', () => {
  it('a day before the birthday', () => {
    const r = run('1990-05-15', '2024-05-14');
    expect(r.cal).toMatchObject({ years: 33, months: 11, days: 29 });
    expect(r).toMatchObject({ nextIn: 1, nextAge: 34, totalMonths: 407, isBirthday: false });
    expect(ymdStr(r.next)).toBe('2024-05-15');
    expect(r.nextWeekday).toBe(3); // Wednesday
  });

  it('on the birthday', () => {
    const r = run('1990-05-15', '2024-05-15');
    expect(r.cal).toMatchObject({ years: 34, months: 0, days: 0 });
    expect(r).toMatchObject({ isBirthday: true, nextIn: 0 });
  });

  it('totals', () => {
    const r = run('2000-01-01', '2024-01-01');
    expect(r.totalDays).toBe(8766); // 24 years with 6 leap days (2000, 04, 08, 12, 16, 20)
    expect(r.totalWeeks).toBe(1252);
    expect(r.weekRem).toBe(2);
    expect(r.totalHours).toBe(8766 * 24);
  });

  it('29 February birthdays fall on 28 February in common years', () => {
    expect(run('2000-02-29', '2001-02-27')).toMatchObject({ nextIn: 1, nextAge: 1 });
    expect(run('2000-02-29', '2001-02-28').cal).toMatchObject({ years: 1, months: 0, days: 0 });
    expect(run('2000-02-29', '2001-02-28').isBirthday).toBe(true);
    expect(ymdStr(run('2000-02-29', '2003-03-01').next)).toBe('2004-02-29');
    expect(run('2000-02-29', '2004-02-29').cal.years).toBe(4);
  });

  it('born today, and birth after as-of', () => {
    expect(run('2024-06-01', '2024-06-01')).toMatchObject({ totalDays: 0, isBirthday: false, nextAge: 1, nextIn: 365 });
    expect(age(parseYmd('2025-01-01')!, parseYmd('2024-01-01')!)).toHaveProperty('error');
  });
});
