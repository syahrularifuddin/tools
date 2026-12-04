import { describe, expect, it } from 'vitest';
import { clock, move } from './logic';

describe('world clock', () => {
  const winter = Date.parse('2024-01-15T03:00:00Z');
  const summer = Date.parse('2024-07-15T03:00:00Z');

  it('compares with the local zone', () => {
    expect(clock('Asia/Tokyo', winter, 'Asia/Jakarta')).toMatchObject({ city: 'Tokyo', diffHours: 2, dayShift: 0, isDay: true, offset: 'UTC+09:00' });
    expect(clock('UTC', winter, 'Asia/Jakarta')).toMatchObject({ city: 'UTC', diffHours: -7, isDay: false });
    expect(clock('Asia/Kolkata', winter, 'Asia/Jakarta').diffHours).toBe(-1.5);
  });

  it('day shift across midnight', () => {
    // 03:00 UTC = 22:00 previous day in New York
    expect(clock('America/New_York', winter, 'Asia/Jakarta')).toMatchObject({ dayShift: -1, diffHours: -12, isDay: false, dst: false });
  });

  it('DST changes the difference', () => {
    expect(clock('Europe/London', summer, 'Asia/Jakarta')).toMatchObject({ diffHours: -6, dst: true });
    expect(clock('Europe/London', winter, 'America/New_York').diffHours).toBe(5);
  });

  it('reorders', () => {
    expect(move(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(move(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(move(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
  });
});
