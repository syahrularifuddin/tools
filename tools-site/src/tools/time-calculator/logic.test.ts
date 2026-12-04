import { describe, expect, it } from 'vitest';
import { addToClock, between, fmtClock } from './logic';
import { parseHms } from '../date-difference/dates';
import { parseDuration } from '../duration-calculator/logic';

const T = (s: string) => parseHms(s)!;
const D = (s: string) => parseDuration(s) as number;
const add = (t: string, d: string) => { const r = addToClock(T(t), D(d)); return `${fmtClock(r.time)} ${r.days}`; };

describe('time calculator', () => {
  it('adds with day carry', () => {
    expect(add('13:45:20', '2:30:50')).toBe('16:16:10 0');
    expect(add('22:30:00', '3:15')).toBe('01:45:00 1');
    expect(add('00:00:00', '49h')).toBe('01:00:00 2');
    expect(add('23:59:59', '1s')).toBe('00:00:00 1');
  });

  it('subtracts with day borrow', () => {
    expect(add('01:00:00', '-2:00')).toBe('23:00:00 -1');
    expect(add('13:45:20', '-13:45:20')).toBe('00:00:00 0');
    expect(add('10:00', '-50h')).toBe('08:00:00 -2');
  });

  it('time between, with overnight wrap', () => {
    expect(between(T('09:00'), T('17:30'))).toEqual({ ms: 8.5 * 3_600_000, overnight: false });
    expect(between(T('22:00'), T('06:30'))).toEqual({ ms: 8.5 * 3_600_000, overnight: true });
    expect(between(T('12:00'), T('12:00'))).toEqual({ ms: 0, overnight: false });
  });

  it('12- and 24-hour display', () => {
    expect(fmtClock(T('00:05:09'), true)).toBe('12:05:09 AM');
    expect(fmtClock(T('12:00:00'), true)).toBe('12:00:00 PM');
    expect(fmtClock(T('16:16:10'), true)).toBe('4:16:10 PM');
    expect(fmtClock(T('16:16:10'))).toBe('16:16:10');
  });
});
