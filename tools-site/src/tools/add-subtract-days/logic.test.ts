import { describe, expect, it } from 'vitest';
import { clamped, shiftDate, validate, type Unit } from './logic';
import { parseYmd, ymdStr, weekday, toDays } from '../date-difference/dates';

const go = (s: string, n: number, u: Unit) => ymdStr(shiftDate(parseYmd(s)!, n, u));

describe('add / subtract dates', () => {
  it('days and weeks across leap days and years', () => {
    expect(go('2024-02-28', 1, 'days')).toBe('2024-02-29');
    expect(go('2023-02-28', 1, 'days')).toBe('2023-03-01');
    expect(go('1900-02-28', 1, 'days')).toBe('1900-03-01');
    expect(go('2000-02-28', 1, 'days')).toBe('2000-02-29');
    expect(go('2024-12-31', 1, 'days')).toBe('2025-01-01');
    expect(go('2024-01-01', -1, 'days')).toBe('2023-12-31');
    expect(go('2024-01-01', 2, 'weeks')).toBe('2024-01-15');
    expect(go('2024-01-01', 100, 'days')).toBe('2024-04-10');
  });

  it('DST does not shift calendar days', () => {
    expect(go('2024-03-09', 1, 'days')).toBe('2024-03-10');
    expect(go('2024-03-30', 2, 'days')).toBe('2024-04-01');
  });

  it('months and years clamp to month end', () => {
    expect(go('2024-01-31', 1, 'months')).toBe('2024-02-29');
    expect(go('2023-01-31', 1, 'months')).toBe('2023-02-28');
    expect(go('2024-03-31', -1, 'months')).toBe('2024-02-29');
    expect(go('2024-02-29', 1, 'years')).toBe('2025-02-28');
    expect(go('2024-02-29', 4, 'years')).toBe('2028-02-29');
    expect(go('2024-05-15', -18, 'months')).toBe('2022-11-15');
    expect(clamped(parseYmd('2024-01-31')!, parseYmd('2024-02-29')!, 'months')).toBe(true);
    expect(clamped(parseYmd('2024-01-15')!, parseYmd('2024-02-15')!, 'months')).toBe(false);
  });

  it('business days skip weekends', () => {
    expect(go('2024-01-05', 1, 'business')).toBe('2024-01-08'); // Fri → Mon
    expect(go('2024-01-01', 10, 'business')).toBe('2024-01-15');
    expect(go('2024-01-08', -1, 'business')).toBe('2024-01-05');
    expect(go('2024-01-06', 0, 'business')).toBe('2024-01-06');
    expect(weekday(toDays(parseYmd(go('2024-01-01', 37, 'business'))!))).not.toBe(0);
  });

  it('validates', () => {
    expect(validate(NaN)).toMatch(/whole/);
    expect(validate(1.5)).toMatch(/whole/);
    expect(validate(1e6)).toMatch(/within/);
    expect(validate(-30)).toBeNull();
  });
});
