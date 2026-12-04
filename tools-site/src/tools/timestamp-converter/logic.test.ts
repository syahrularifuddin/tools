import { describe, expect, it } from 'vitest';
import { allUnits, detectUnit, parseTimestamp, subMs } from './logic';
import { relative } from '../relative-time/relative';
import { isoInZone, rfc2822 } from '../date-difference/dates';

const ok = (s: string, u?: Parameters<typeof parseTimestamp>[1]) => {
  const r = parseTimestamp(s, u);
  if ('error' in r) throw new Error(r.error);
  return r;
};

describe('timestamp converter', () => {
  it('detects units by magnitude', () => {
    expect(detectUnit('1700000000')).toBe('s');
    expect(detectUnit('1700000000000')).toBe('ms');
    expect(detectUnit('1700000000000000')).toBe('us');
    expect(detectUnit('1700000000000000000')).toBe('ns');
    expect(detectUnit('0')).toBe('s');
  });

  it('converts 1700000000 in every unit to the same instant', () => {
    for (const s of ['1700000000', '1700000000000', '1700000000000000', '1700000000000000000', '1,700,000,000']) {
      expect(new Date(ok(s).ms).toISOString()).toBe('2023-11-14T22:13:20.000Z');
    }
  });

  it('keeps nanosecond precision with BigInt', () => {
    const r = ok('1700000000123456789');
    expect(r.unit).toBe('ns');
    expect(allUnits(r.ns)).toEqual({ s: '1700000000', ms: '1700000000123', us: '1700000000123456', ns: '1700000000123456789' });
    expect(subMs(r.ns)).toBe(456789);
  });

  it('handles negative timestamps and dates before 1970', () => {
    expect(new Date(ok('-86400').ms).toISOString()).toBe('1969-12-31T00:00:00.000Z');
    expect(new Date(ok('-1').ms).toISOString()).toBe('1969-12-31T23:59:59.000Z');
    expect(allUnits(ok('-1500', 'ms').ns).s).toBe('-2'); // floored
    expect(new Date(ok('-2208988800').ms).toISOString()).toBe('1900-01-01T00:00:00.000Z');
  });

  it('accepts fractional seconds and a forced unit', () => {
    expect(ok('1.5').ms).toBe(1500);
    expect(ok('1700000000', 'ms').ms).toBe(1700000000);
  });

  it('rejects junk and out-of-range values', () => {
    expect(parseTimestamp('')).toHaveProperty('error');
    expect(parseTimestamp('12abc')).toHaveProperty('error');
    expect(parseTimestamp('1e9')).toHaveProperty('error');
    expect(parseTimestamp('9999999999999999', 's')).toHaveProperty('error');
  });

  it('formats in a zone', () => {
    const ms = ok('1700000000').ms;
    expect(isoInZone(ms, 'Asia/Jakarta')).toBe('2023-11-15T05:13:20+07:00');
    expect(isoInZone(ms, 'America/New_York')).toBe('2023-11-14T17:13:20-05:00');
    expect(rfc2822(ms, 'UTC')).toBe('Tue, 14 Nov 2023 22:13:20 +0000');
    expect(relative(-3 * 86_400_000)).toBe('3 days ago');
  });
});
