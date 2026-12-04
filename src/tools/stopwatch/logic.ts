// Stopwatch maths. Times are milliseconds computed from timestamps, never counted ticks.

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** 83456 → "01:23.45"; 3723450 → "1:02:03.45". Truncates to hundredths (a stopwatch never rounds up). */
export function formatStopwatch(ms: number): string {
  const cs = Math.floor(Math.max(0, ms) / 10);
  const h = Math.floor(cs / 360000);
  const m = Math.floor(cs / 6000) % 60;
  const s = Math.floor(cs / 100) % 60;
  const c = cs % 100;
  return h ? `${h}:${pad(m)}:${pad(s)}.${pad(c)}` : `${pad(m)}:${pad(s)}.${pad(c)}`;
}

/** Elapsed ms: time banked before the last start plus the running stretch. */
export const elapsed = (banked: number, startedAt: number | null, now: number) => banked + (startedAt === null ? 0 : now - startedAt);

export interface LapRow { n: number; lap: number; split: number; tag: '' | 'fastest' | 'slowest' }

/** Splits are the elapsed times when Lap was pressed. Fastest/slowest are marked once there are 2+ laps. */
export function lapRows(splits: number[]): LapRow[] {
  const rows: LapRow[] = splits.map((split, i) => ({ n: i + 1, lap: split - (splits[i - 1] ?? 0), split, tag: '' }));
  if (rows.length >= 2) {
    const laps = rows.map((r) => r.lap);
    const min = Math.min(...laps), max = Math.max(...laps);
    if (min !== max) {
      rows[laps.indexOf(min)].tag = 'fastest';
      rows[laps.indexOf(max)].tag = 'slowest';
    }
  }
  return rows;
}

export function lapsText(splits: number[]): string {
  return ['Lap\tLap time\tTotal', ...lapRows(splits).map((r) => `${r.n}\t${formatStopwatch(r.lap)}\t${formatStopwatch(r.split)}${r.tag ? `\t${r.tag}` : ''}`)].join('\n');
}
