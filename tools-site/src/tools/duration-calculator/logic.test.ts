import { describe, expect, it } from 'vitest';
import { formatHms, parseDuration, sumLines, toIso } from './logic';

const H = 3_600_000, M = 60_000;

describe('duration parsing', () => {
  it('reads clock, unit and ISO formats', () => {
    expect(parseDuration('1:30')).toBe(90 * M);
    expect(parseDuration('1:30:15')).toBe(90 * M + 15_000);
    expect(parseDuration('100:00:00')).toBe(100 * H);
    expect(parseDuration('1h 30m')).toBe(90 * M);
    expect(parseDuration('1h30m15s')).toBe(90 * M + 15_000);
    expect(parseDuration('90 min')).toBe(90 * M);
    expect(parseDuration('1.5h')).toBe(90 * M);
    expect(parseDuration('2 days, 3 hours')).toBe(51 * H);
    expect(parseDuration('1w')).toBe(168 * H);
    expect(parseDuration('250ms')).toBe(250);
    expect(parseDuration('PT90M')).toBe(90 * M);
    expect(parseDuration('P1DT2H30M')).toBe(26.5 * H);
    expect(parseDuration('pt1.5s')).toBe(1500);
    expect(parseDuration('P2W')).toBe(336 * H);
    expect(parseDuration('-0:30')).toBe(-30 * M);
    expect(parseDuration('−10m')).toBe(-10 * M);
  });

  it('rejects junk with a reason', () => {
    for (const s of ['', '90', '1:75', '1:30:60', 'abc', '5 parsecs', 'P', 'PT', 'P1Y', 'P1M', '1h junk', 'P1DT']) {
      expect(parseDuration(s), s).toHaveProperty('error');
    }
    expect(parseDuration('90')).toEqual({ error: '"90": add a unit, like 90m or 90h' });
  });
});

describe('totals and formatting', () => {
  it('adds and subtracts lines', () => {
    const r = sumLines('1:30:00\n45m\n\n-10m 30s');
    expect(r.total).toBe(2 * H + 4 * M + 30_000);
    expect(r.errors).toEqual([]);
    expect(sumLines('1h\nnope').errors).toHaveLength(1);
  });

  it('formats h:m:s past 24 hours, negatives and fractions', () => {
    expect(formatHms(26.5 * H)).toBe('26:30:00');
    expect(formatHms(-30 * M)).toBe('-0:30:00');
    expect(formatHms(1500)).toBe('0:00:01.5');
    expect(formatHms(0)).toBe('0:00:00');
  });

  it('normalises ISO 8601 both ways', () => {
    expect(toIso(parseDuration('PT90M') as number)).toBe('PT1H30M');
    expect(toIso(26.5 * H)).toBe('P1DT2H30M');
    expect(toIso(26.5 * H, false)).toBe('PT26H30M');
    expect(toIso(48 * H)).toBe('P2D');
    expect(toIso(1500)).toBe('PT1.5S');
    expect(toIso(0)).toBe('PT0S');
    expect(toIso(-30 * M)).toBe('-PT30M');
  });
});
