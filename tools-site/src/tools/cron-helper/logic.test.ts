import { describe, it, expect, afterEach } from 'vitest';
import { parseCron, explain, nextRuns, PRESETS } from './logic';

const ex = (e: string) => {
  const r = parseCron(e);
  if (!r.cron) throw new Error(r.error);
  return explain(r.cron);
};
const runs = (e: string, from: string, n = 10, utc = true) => {
  const r = parseCron(e);
  if (!r.cron) throw new Error(r.error);
  return nextRuns(r.cron, Date.parse(from), n, utc).map((d) => d.toISOString());
};

describe('parse', () => {
  it('expands fields', () => {
    const c = parseCron('*/15 9-17 1,15 JAN-MAR MON-FRI').cron!;
    expect(c.minute.values).toEqual([0, 15, 30, 45]);
    expect(c.hour.values).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
    expect(c.dom.values).toEqual([1, 15]);
    expect(c.month.values).toEqual([1, 2, 3]);
    expect(c.dow.values).toEqual([1, 2, 3, 4, 5]);
    expect(c.seconds).toBeNull();
  });
  it('7 is Sunday, steps from a start, ? as *, lower-case names, 6 fields', () => {
    expect(parseCron('0 0 * * 7').cron!.dow.values).toEqual([0]);
    expect(parseCron('0 0 * * 5-7').cron!.dow.values).toEqual([0, 5, 6]);
    expect(parseCron('5/20 * * * *').cron!.minute.values).toEqual([5, 25, 45]);
    expect(parseCron('0 0 ? * sun').cron!.dow.values).toEqual([0]);
    const six = parseCron('*/20 0 0 * * *').cron!;
    expect(six.seconds!.values).toEqual([0, 20, 40]);
  });
  it('macros', () => {
    expect(ex('@daily')).toBe('At 00:00.');
    expect(ex('@weekly')).toBe('At 00:00, on Sunday.');
    expect(parseCron('@reboot').error).toMatch(/no schedule/);
    expect(parseCron('@sometimes').error).toMatch(/Unknown shortcut/);
  });
  it('errors', () => {
    expect(parseCron('').error).toMatch(/Enter/);
    expect(parseCron('* * * *').error).toBe('Expected 5 or 6 fields, found 4');
    expect(parseCron('75 * * * *').error).toBe('Minute: 75 is out of range 0–59');
    expect(parseCron('0 24 * * *').error).toBe('Hour: 24 is out of range 0–23');
    expect(parseCron('0 0 0 * *').error).toBe('Day of month: 0 is out of range 1–31');
    expect(parseCron('0 0 L * *').error).toMatch(/Quartz-style/);
    expect(parseCron('0 0 * * 5#2').error).toMatch(/Quartz-style/);
    expect(parseCron('0 0 * * WED').error).toBeUndefined();
    expect(parseCron('0 0 * FOO *').error).toBe('Month: "FOO" is not a valid value');
    expect(parseCron('*/0 * * * *').error).toMatch(/step/);
    expect(parseCron('0 17-9 * * *').error).toMatch(/backwards/);
    expect(parseCron('1,,2 * * * *').error).toMatch(/empty/);
    expect(parseCron('1-2-3 * * * *').error).toMatch(/not a valid range/);
    expect(parseCron('a b c d e f g').error).toBe('Expected 5 or 6 fields, found 7');
  });
});

describe('explain', () => {
  it.each([
    ['* * * * *', 'Every minute.'],
    ['0 9 * * 1-5', 'At 09:00, Monday through Friday.'],
    ['*/15 9-17 * * *', 'Every 15 minutes, between 09:00 and 17:59.'],
    ['0 9,17 * * *', 'At 09:00 and 17:00.'],
    ['5 * * * *', 'At minute 5 past every hour.'],
    ['0,30 * * * *', 'At minute 0 and 30 past every hour.'],
    ['0 */2 * * *', 'At minute 0, every 2 hours.'],
    ['0 0 1 * *', 'At 00:00, on day 1 of the month.'],
    ['0 0 1 1 *', 'At 00:00, on day 1 of the month, in January.'],
    ['30 8 1 * MON', 'At 08:30, on day 1 of the month or on Monday.'],
    ['0 0 1,15 */3 *', 'At 00:00, on days 1 and 15 of the month, every 3 months.'],
    ['*/10 * * * * *', 'Every 10 seconds.'],
    ['0 0 12 * * *', 'At 12:00:00.'],
    ['0 * * * * *', 'At second 0 of every minute.'],
    ['0 0 */2 * *', 'At 00:00, every 2 days of the month.'],
    ['0 12 * * 6,0', 'At 12:00, on Saturday and Sunday.'],
  ])('%s', (e, want) => expect(ex(e)).toBe(want));
  it('every preset explains', () => {
    for (const p of PRESETS) expect(ex(p.expr)).toMatch(/^[A-Z].*\.$/);
  });
});

describe('next runs', () => {
  afterEach(() => { delete process.env.TZ; });

  it('weekdays at 09:00 (UTC)', () => {
    // 1 January 2026 is a Thursday.
    expect(runs('0 9 * * 1-5', '2026-01-01T00:00:00Z', 4)).toEqual([
      '2026-01-01T09:00:00.000Z', '2026-01-02T09:00:00.000Z', '2026-01-05T09:00:00.000Z', '2026-01-06T09:00:00.000Z',
    ]);
  });
  it('is strictly after the start', () => {
    expect(runs('0 9 * * *', '2026-01-01T09:00:00Z', 1)).toEqual(['2026-01-02T09:00:00.000Z']);
    expect(runs('* * * * *', '2026-01-01T09:00:30Z', 2)).toEqual(['2026-01-01T09:01:00.000Z', '2026-01-01T09:02:00.000Z']);
  });
  it('seconds field', () => {
    expect(runs('*/10 * * * * *', '2026-01-01T00:00:05Z', 3)).toEqual(['2026-01-01T00:00:10.000Z', '2026-01-01T00:00:20.000Z', '2026-01-01T00:00:30.000Z']);
  });
  it('29 February and impossible dates', () => {
    expect(runs('0 0 29 2 *', '2026-03-01T00:00:00Z', 2)).toEqual(['2028-02-29T00:00:00.000Z', '2032-02-29T00:00:00.000Z']);
    expect(runs('0 0 30 2 *', '2026-01-01T00:00:00Z')).toEqual([]);
    expect(runs('0 0 31 * *', '2026-04-01T00:00:00Z', 2)).toEqual(['2026-05-31T00:00:00.000Z', '2026-07-31T00:00:00.000Z']);
  });
  it('day of month OR day of week when both are restricted', () => {
    // February 2026: Fridays are 6, 13, 20, 27.
    expect(runs('0 0 13 * 5', '2026-02-01T00:00:00Z', 5).map((d) => d.slice(5, 10))).toEqual(['02-06', '02-13', '02-20', '02-27', '03-06']);
    // */2 starts with *, so Vixie cron ANDs: odd days that are Fridays.
    expect(runs('0 0 */2 * 5', '2026-02-01T00:00:00Z', 2).map((d) => d.slice(5, 10))).toEqual(['02-13', '02-27']);
  });
  it('local time skips a DST gap', () => {
    process.env.TZ = 'America/New_York';
    // Clocks jump from 02:00 to 03:00 on 8 March 2026, so 02:30 doesn't exist that day.
    const got = runs('30 2 * * *', '2026-03-07T12:00:00-05:00', 2, false);
    expect(got).toEqual(['2026-03-09T06:30:00.000Z', '2026-03-10T06:30:00.000Z']);
    expect(runs('0 9 * * *', '2026-03-07T12:00:00-05:00', 1, false)).toEqual(['2026-03-08T13:00:00.000Z']);
  });
  it('local time in Jakarta (UTC+7, no DST)', () => {
    process.env.TZ = 'Asia/Jakarta';
    expect(runs('0 9 * * *', '2026-01-01T00:00:00Z', 1, false)).toEqual(['2026-01-01T02:00:00.000Z']);
  });
});
