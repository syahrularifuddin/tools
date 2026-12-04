import { describe, expect, it } from 'vitest';
import { formatPattern, formats, parseAny } from './logic';

const NOW = Date.parse('2024-03-10T07:30:00Z');
const ms = (s: string, tz = 'Asia/Jakarta') => {
  const r = parseAny(s, tz, NOW);
  if ('error' in r) throw new Error(r.error);
  return r.ms;
};
const get = (m: number, tz: string) => Object.fromEntries(formats(m, tz).map((x) => [x.label, x.value]));

describe('parseAny', () => {
  it('reads now, timestamps, zoned and local strings', () => {
    expect(ms('now')).toBe(NOW);
    expect(ms('1710055800')).toBe(NOW);
    expect(ms('2024-03-10T07:30:00Z')).toBe(NOW);
    expect(ms('2024-03-10T14:30')).toBe(NOW); // clock time in Jakarta
    expect(ms('2024-03-10 14:30:00')).toBe(NOW);
    expect(ms('Sun, 10 Mar 2024 14:30:00 +0700')).toBe(NOW);
    expect(ms('2024-03-10')).toBe(Date.parse('2024-03-09T17:00:00Z')); // midnight in Jakarta
  });
  it('reads browser-parsed forms without a zone in the chosen zone, whatever the machine zone', () => {
    const tokyo = Date.parse('2024-03-10T01:00:00Z');
    expect(ms('2024-03-10 10:00', 'Asia/Tokyo')).toBe(tokyo);
    expect(ms('Mar 10 2024 10:00', 'Asia/Tokyo')).toBe(tokyo);
    expect(ms('2024', 'Asia/Tokyo')).toBe(Date.parse('2023-12-31T15:00:00Z'));
    expect(ms('2024-03', 'Asia/Tokyo')).toBe(Date.parse('2024-02-29T15:00:00Z'));
    expect(ms('Mar 10 2024 10:00 GMT', 'Asia/Tokyo')).toBe(Date.parse('2024-03-10T10:00:00Z'));
  });
  it('rejects junk', () => {
    expect(parseAny('', 'UTC', NOW)).toHaveProperty('error');
    expect(parseAny('not a date', 'UTC', NOW)).toHaveProperty('error');
  });
  it('notes DST gaps', () => {
    const r = parseAny('2024-03-10T02:30', 'America/New_York', NOW);
    expect('note' in r && r.note).toMatch(/skipped/);
  });
});

describe('formats', () => {
  it('produces every standard form', () => {
    const f = get(NOW, 'Asia/Jakarta');
    expect(f['ISO 8601']).toBe('2024-03-10T14:30:00+07:00');
    expect(f['ISO 8601 UTC']).toBe('2024-03-10T07:30:00.000Z');
    expect(f['ISO 8601 basic']).toBe('20240310T143000+0700');
    expect(f['ISO basic UTC']).toBe('20240310T073000Z');
    expect(f['ISO week date']).toBe('2024-W10-7');
    expect(f['ISO ordinal date']).toBe('2024-070');
    expect(f['RFC 2822']).toBe('Sun, 10 Mar 2024 14:30:00 +0700');
    expect(f['HTTP date']).toBe('Sun, 10 Mar 2024 07:30:00 GMT');
    expect(f['SQL datetime']).toBe('2024-03-10 14:30:00');
    expect(f['Unix seconds']).toBe('1710055800');
  });
  it('ISO week edges', () => {
    expect(get(Date.parse('2021-01-03T12:00:00Z'), 'UTC')['ISO week date']).toBe('2020-W53-7');
    expect(get(Date.parse('2026-12-31T12:00:00Z'), 'UTC')['ISO week date']).toBe('2026-W53-4');
    expect(get(Date.parse('2024-12-31T12:00:00Z'), 'UTC')['ISO ordinal date']).toBe('2024-366');
  });
  it('keeps milliseconds and negative offsets', () => {
    expect(get(NOW + 45, 'America/New_York')['ISO 8601']).toBe('2024-03-10T03:30:00.045-04:00');
  });
});

describe('formatPattern', () => {
  it('formats tokens and escapes', () => {
    expect(formatPattern(NOW, 'Asia/Jakarta', 'ddd, DD MMM YYYY HH:mm:ss Z')).toBe('Sun, 10 Mar 2024 14:30:00 +07:00');
    expect(formatPattern(NOW, 'Asia/Jakarta', 'dddd D MMMM YY, h:mm A [week] W, [day] DDDD')).toBe('Sunday 10 March 24, 2:30 PM week 10, day 070');
    expect(formatPattern(NOW, 'UTC', 'X x SSS ZZ')).toBe('1710055800 1710055800000 000 +0000');
    expect(formatPattern(Date.parse('2024-01-01T00:05:00Z'), 'UTC', 'hh:mm a')).toBe('12:05 am');
  });
  it('reads offsets after a space', () => {
    const at = (x: string) => { const r = parseAny(x, 'Europe/London', 0); return 'ms' in r ? new Date(r.ms).toISOString() : r.error; };
    expect(at('2024-03-10 14:30 +07:00')).toBe('2024-03-10T07:30:00.000Z');
    expect(at('2024-03-10 14:30:00 +0700')).toBe('2024-03-10T07:30:00.000Z');
    expect(at('2024-03-10T14:30:00 -05:00')).toBe('2024-03-10T19:30:00.000Z');
    expect(at('2024-03-10 14:30 UTC')).toBe('2024-03-10T14:30:00.000Z');
    expect(at('20240310')).toBe('2024-03-10T00:00:00.000Z');
  });
});
