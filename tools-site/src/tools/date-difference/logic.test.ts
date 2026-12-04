import { describe, expect, it } from 'vitest';
import { difference } from './logic';
import { parseWall } from './dates';

const run = (a: string, b: string, o: { includeEnd?: boolean; withTime?: boolean; tz?: string } = {}) =>
  difference({ a: parseWall(a)!, b: parseWall(b)!, includeEnd: o.includeEnd ?? false, withTime: o.withTime ?? false, tz: o.tz ?? 'UTC' });

describe('date difference', () => {
  it('a leap year: 2024-01-01 → 2024-12-31', () => {
    const r = run('2024-01-01', '2024-12-31');
    expect(r).toMatchObject({ sign: 1, totalDays: 365, weeks: 52, weekDays: 1, businessDays: 261, hours: 8760 });
    expect(r.cal).toMatchObject({ years: 0, months: 11, days: 30 });
    expect(run('2024-01-01', '2024-12-31', { includeEnd: true })).toMatchObject({ totalDays: 366, businessDays: 262 });
    expect(run('2024-01-01', '2024-12-31', { includeEnd: true }).cal).toMatchObject({ years: 1, months: 0, days: 0 });
  });

  it('century rules: 1900 is not leap, 2000 is', () => {
    expect(run('1900-02-28', '1900-03-01').totalDays).toBe(1);
    expect(run('2000-02-28', '2000-03-01').totalDays).toBe(2);
    expect(run('1900-01-01', '2000-01-01').totalDays).toBe(36524);
  });

  it('reversed dates give a negative sign and the same size', () => {
    const r = run('2024-03-01', '2023-01-01');
    expect(r.sign).toBe(-1);
    expect(r.totalDays).toBe(425);
    expect(r.cal).toMatchObject({ years: 1, months: 2, days: 0 });
  });

  it('counts calendar days across DST, and real hours with times', () => {
    expect(run('2024-03-09', '2024-03-11', { tz: 'America/New_York' }).totalDays).toBe(2);
    const t = run('2024-03-10T00:00', '2024-03-11T00:00', { withTime: true, tz: 'America/New_York' });
    expect(t).toMatchObject({ totalDays: 1, hours: 23, dstShiftMin: -60 });
    const f = run('2024-10-27T00:00', '2024-10-28T00:00', { withTime: true, tz: 'Europe/London' });
    expect(f).toMatchObject({ hours: 25, dstShiftMin: 60 });
  });

  it('times that cross midnight', () => {
    const r = run('2024-01-01T22:00', '2024-01-03T06:30', { withTime: true });
    expect(r.cal).toMatchObject({ days: 1, h: 8, mi: 30 });
    expect(r.totalDays).toBe(1);
    expect(r.hours).toBe(32.5);
  });

  it('same day is zero', () => {
    expect(run('2024-05-05', '2024-05-05')).toMatchObject({ totalDays: 0, businessDays: 0 });
    expect(run('2024-05-06', '2024-05-06', { includeEnd: true })).toMatchObject({ totalDays: 1, businessDays: 1 });
  });
});
