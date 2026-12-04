import { describe, expect, it } from 'vitest';
import { breakdown, shift, validate } from './logic';
import { bestUnit, relative } from './relative';
import { isoInZone } from '../date-difference/dates';

const NOW = Date.parse('2024-03-09T12:00:00Z');
const H = 3_600_000, D = 24 * H;

describe('relative time', () => {
  it('picks the best unit', () => {
    expect(bestUnit(-10_000)).toEqual({ value: -10, unit: 'second' });
    expect(bestUnit(5 * 60_000)).toEqual({ value: 5, unit: 'minute' });
    expect(bestUnit(-3 * H)).toEqual({ value: -3, unit: 'hour' });
    expect(bestUnit(-3 * D)).toEqual({ value: -3, unit: 'day' });
    expect(bestUnit(14 * D)).toEqual({ value: 2, unit: 'week' });
    expect(bestUnit(-90 * D)).toEqual({ value: -3, unit: 'month' });
    expect(bestUnit(-3 * 365 * D)).toEqual({ value: -3, unit: 'year' });
  });

  it('formats with Intl.RelativeTimeFormat', () => {
    expect(relative(-3 * D)).toBe('3 days ago');
    expect(relative(-D)).toBe('yesterday');
    expect(relative(2 * H)).toBe('in 2 hours');
    expect(relative(0)).toBe('now');
  });

  it('exact breakdown on the wall clock', () => {
    expect(breakdown(NOW, Date.parse('2025-05-10T15:30:20Z'), 'UTC')).toMatchObject({ sign: 1, years: 1, months: 2, days: 1, h: 3, mi: 30, s: 20 });
    expect(breakdown(NOW, NOW - 90_000, 'UTC')).toMatchObject({ sign: -1, days: 0, h: 0, mi: 1, s: 30 });
  });

  it('now + amount keeps the clock time across DST for days', () => {
    // 2024-03-09 07:00 in New York (EST); +1 day lands on 07:00 EDT, 23 real hours later
    const ny = Date.parse('2024-03-09T12:00:00Z');
    expect(isoInZone(shift(ny, 1, 'days', 'America/New_York'), 'America/New_York')).toBe('2024-03-10T07:00:00-04:00');
    expect(isoInZone(shift(ny, 24, 'hours', 'America/New_York'), 'America/New_York')).toBe('2024-03-10T08:00:00-04:00');
    expect(isoInZone(shift(ny, 3, 'weeks', 'UTC'), 'UTC')).toBe('2024-03-30T12:00:00+00:00');
    expect(isoInZone(shift(Date.parse('2024-01-31T00:00:00Z'), 1, 'months', 'UTC'), 'UTC')).toBe('2024-02-29T00:00:00+00:00');
    expect(isoInZone(shift(NOW, -1, 'years', 'UTC'), 'UTC')).toBe('2023-03-09T12:00:00+00:00');
  });

  it('validates', () => {
    expect(validate(NaN, 'days')).toMatch(/number/);
    expect(validate(1.5, 'days')).toMatch(/whole/);
    expect(validate(1.5, 'hours')).toBeNull();
    expect(validate(1e9, 'years')).toMatch(/large/);
  });
});
