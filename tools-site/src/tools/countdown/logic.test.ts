import { describe, expect, it } from 'vitest';
import { timeLeft } from './logic';
import { parseWall, zonedToUtc } from '../date-difference/dates';

describe('countdown', () => {
  it('splits time left into d/h/m/s', () => {
    const now = Date.parse('2024-12-30T10:00:00Z');
    expect(timeLeft(Date.parse('2025-01-01T00:00:00Z'), now)).toEqual({ passed: false, totalSeconds: 136800, days: 1, hours: 14, minutes: 0, seconds: 0 });
    expect(timeLeft(now + 61_500, now)).toMatchObject({ minutes: 1, seconds: 2 }); // rounds up toward the event
  });

  it('counts up after the target', () => {
    expect(timeLeft(0, 90_061_000)).toEqual({ passed: true, totalSeconds: 90061, days: 1, hours: 1, minutes: 1, seconds: 1 });
    expect(timeLeft(1000, 1000)).toMatchObject({ passed: true, totalSeconds: 0 });
  });

  it('a target in a DST zone: New York New Year from London, 23:00 UTC+0 → 05:00 next day', () => {
    const t = zonedToUtc('America/New_York', parseWall('2025-01-01T00:00')!).ms;
    expect(timeLeft(t, Date.parse('2024-12-31T23:00:00Z'))).toMatchObject({ days: 0, hours: 6, minutes: 0 });
  });

  it('leap day in the range', () => {
    expect(timeLeft(Date.parse('2024-03-01T00:00:00Z'), Date.parse('2024-02-28T00:00:00Z')).days).toBe(2);
    expect(timeLeft(Date.parse('2023-03-01T00:00:00Z'), Date.parse('2023-02-28T00:00:00Z')).days).toBe(1);
  });
});
