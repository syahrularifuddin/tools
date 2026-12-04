import { describe, expect, it } from 'vitest';
import { formatStopwatch, elapsed, lapRows, lapsText } from './logic';

describe('stopwatch', () => {
  it('formats', () => {
    expect(formatStopwatch(0)).toBe('00:00.00');
    expect(formatStopwatch(83456)).toBe('01:23.45');
    expect(formatStopwatch(59999)).toBe('00:59.99'); // truncates, never shows a second early
    expect(formatStopwatch(3723450)).toBe('1:02:03.45');
    expect(formatStopwatch(-5)).toBe('00:00.00');
    expect(formatStopwatch(100 * 3600000)).toBe('100:00:00.00');
  });

  it('elapsed survives pauses and background tabs (timestamps only)', () => {
    expect(elapsed(0, 1000, 4500)).toBe(3500);
    expect(elapsed(3500, null, 99999)).toBe(3500);
    expect(elapsed(3500, 10000, 12000)).toBe(5500);
  });

  it('lap maths', () => {
    const rows = lapRows([12000, 25500, 36000, 50000]);
    expect(rows.map((r) => r.lap)).toEqual([12000, 13500, 10500, 14000]);
    expect(rows.map((r) => r.tag)).toEqual(['', '', 'fastest', 'slowest']);
    expect(rows.at(-1)!.split).toBe(50000);
    expect(lapRows([1000])[0].tag).toBe('');
    expect(lapRows([1000, 2000]).map((r) => r.tag)).toEqual(['', '']); // equal laps: no highlight
    expect(lapRows([])).toEqual([]);
  });

  it('copies as tab-separated text', () => {
    expect(lapsText([12000, 25500])).toBe('Lap\tLap time\tTotal\n1\t00:12.00\t00:12.00\tfastest\n2\t00:13.50\t00:25.50\tslowest');
  });
});
