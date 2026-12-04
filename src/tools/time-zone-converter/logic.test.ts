import { describe, expect, it } from 'vitest';
import { dstNote, rowFor, shiftLabel } from './logic';
import { parseWall, zonedToUtc } from '../date-difference/dates';

const convert = (dt: string, from: string, to: string) => {
  const w = parseWall(dt)!;
  const r = zonedToUtc(from, w);
  return { r, row: rowFor(to, r.ms, w) };
};

describe('time zone converter', () => {
  it('New York 09:00 in January → Tokyo 23:00 same day, UTC 14:00', () => {
    expect(convert('2024-01-15T09:00', 'America/New_York', 'Asia/Tokyo').row).toMatchObject({ iso: '2024-01-15T23:00:00+09:00', dayShift: 0, dst: false });
    expect(convert('2024-01-15T09:00', 'America/New_York', 'UTC').row.iso).toBe('2024-01-15T14:00:00+00:00');
  });

  it('day shift forward and back', () => {
    expect(convert('2024-01-15T20:00', 'America/New_York', 'Asia/Tokyo').row.dayShift).toBe(1);
    expect(convert('2024-01-15T06:00', 'Asia/Tokyo', 'America/Los_Angeles').row.dayShift).toBe(-1);
    expect(shiftLabel(1)).toBe('+1 day');
    expect(shiftLabel(-1)).toBe('−1 day');
    expect(shiftLabel(0)).toBe('');
  });

  it('summer time in London and New York', () => {
    const { row } = convert('2024-07-01T12:00', 'Europe/London', 'America/New_York');
    expect(row).toMatchObject({ iso: '2024-07-01T07:00:00-04:00', dst: true, offset: 'UTC−04:00' });
  });

  it('half-hour and 45-minute zones', () => {
    expect(convert('2024-01-01T00:00', 'UTC', 'Asia/Kolkata').row.iso).toBe('2024-01-01T05:30:00+05:30');
    expect(convert('2024-01-01T00:00', 'UTC', 'Asia/Kathmandu').row.iso).toBe('2024-01-01T05:45:00+05:45');
  });

  it('explains gaps and overlaps', () => {
    const g = convert('2026-03-08T02:30', 'America/New_York', 'UTC');
    expect(g.row.iso).toBe('2026-03-08T07:30:00+00:00');
    expect(dstNote('America/New_York', parseWall('2026-03-08T02:30')!, g.r)).toMatch(/does not exist.*03:30/);
    const o = convert('2024-10-27T01:30', 'Europe/London', 'UTC');
    expect(o.row.iso).toBe('2024-10-27T00:30:00+00:00');
    expect(dstNote('Europe/London', parseWall('2024-10-27T01:30')!, o.r)).toMatch(/twice.*60 minutes later/);
  });
});
