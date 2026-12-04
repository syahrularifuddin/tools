import { describe, expect, it } from 'vitest';
import { fmtDuration, parseDuration, riegel, solve, splits, validate, KM_PER_MI } from './logic';

describe('running pace', () => {
  it('parses durations', () => {
    expect(parseDuration('20:00')).toBe(1200);
    expect(parseDuration('1:02:03')).toBe(3723);
    expect(parseDuration('45')).toBe(2700); // plain number = minutes
    expect(parseDuration('4:05.5')).toBe(245.5);
    expect(parseDuration('4,5')).toBe(270);
    for (const bad of ['', 'abc', '1:60', '1:2:3:4', '-5', '1::2', '1.5:00']) expect(parseDuration(bad), bad).toBeNaN();
  });

  it('formats durations without 60-second carries', () => {
    expect(fmtDuration(1200)).toBe('20:00');
    expect(fmtDuration(3723)).toBe('1:02:03');
    expect(fmtDuration(59.6)).toBe('1:00');
    expect(fmtDuration(3599.7)).toBe('1:00:00');
    expect(fmtDuration(NaN)).toBe('—');
  });

  it('solves the missing value', () => {
    expect(solve('pace', { km: 5, sec: 1200, secPerKm: NaN }).secPerKm).toBe(240); // 4:00 /km
    expect(solve('time', { km: 42.195, sec: NaN, secPerKm: 300 }).sec).toBeCloseTo(12658.5, 6); // 3:30:59
    expect(fmtDuration(solve('time', { km: 42.195, sec: NaN, secPerKm: 300 }).sec)).toBe('3:30:59');
    expect(solve('distance', { km: NaN, sec: 3600, secPerKm: 300 }).km).toBe(12);
    // 8:00 /mi = 4:58.3 /km
    expect(fmtDuration(480 / KM_PER_MI)).toBe('4:58');
  });

  it("Riegel: 5K in 20:00 predicts a 10K in about 41:42 (2501.9 s)", () => {
    const t = riegel(1200, 5, 10);
    expect(t).toBeCloseTo(2501.9, 1);
    expect(fmtDuration(t)).toBe('41:42');
    expect(riegel(1200, 5, 5)).toBe(1200);
  });

  it('splits include a final partial split', () => {
    const r = splits(5.5, 300, 1);
    expect(r).toHaveLength(6);
    expect(r[4]).toEqual({ at: 5, sec: 1500 });
    expect(r[5]).toEqual({ at: 5.5, sec: 1650 });
    expect(splits(10, 300, 1)).toHaveLength(10);
    expect(splits(1000, 300, 1, 200)).toHaveLength(200);
  });

  it('validates', () => {
    expect(validate('pace', { km: 5, sec: 1200, secPerKm: NaN })).toBeNull();
    expect(validate('pace', { km: 0, sec: 1200, secPerKm: NaN })).toMatch(/distance/);
    expect(validate('time', { km: 5, sec: NaN, secPerKm: NaN })).toMatch(/pace/);
    expect(validate('distance', { km: NaN, sec: NaN, secPerKm: 300 })).toMatch(/time/);
    expect(validate('pace', { km: 5, sec: 60, secPerKm: NaN })).toMatch(/faster/);
    expect(validate('distance', { km: NaN, sec: 1e7, secPerKm: 300 })).toMatch(/distance|time/);
  });
});
