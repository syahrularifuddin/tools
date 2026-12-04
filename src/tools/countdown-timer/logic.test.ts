import { describe, expect, it } from 'vitest';
import { formatCountdown, durationMs, remaining } from './logic';

describe('countdown', () => {
  it('formats, rounding up', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(1)).toBe('00:01');
    expect(formatCountdown(1000)).toBe('00:01');
    expect(formatCountdown(1001)).toBe('00:02');
    expect(formatCountdown(25 * 60000)).toBe('25:00');
    expect(formatCountdown((3600 + 30 * 60 + 15) * 1000)).toBe('1:30:15');
    expect(formatCountdown(-500)).toBe('00:00');
  });

  it('durations', () => {
    expect(durationMs(1, 30, 15)).toEqual({ ms: 5415000, error: '' });
    expect(durationMs(0, 90, 0).ms).toBe(5400000);
    expect(durationMs(0, 0, 0).error).toBe('Set at least one second.');
    expect(durationMs(0, NaN, 0).error).toBe('Use positive numbers.');
    expect(durationMs(-1, 0, 0).error).toBe('Use positive numbers.');
    expect(durationMs(100, 0, 0).error).toMatch(/100 hours/);
    expect(durationMs(99, 59, 59).error).toBe('');
  });

  it('remaining comes from timestamps', () => {
    expect(remaining(10_000, 4_000)).toBe(6000);
    expect(remaining(10_000, 60_000)).toBe(0); // tab was asleep past the end
  });
});
