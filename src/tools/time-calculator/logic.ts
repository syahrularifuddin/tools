import type { Hms } from '../date-difference/dates';

const DAY = 86_400_000;
const toMs = (t: Hms) => ((t.h * 60 + t.mi) * 60 + t.s) * 1000 + t.ms;
function fromMs(ms: number): Hms {
  return { h: Math.floor(ms / 3_600_000), mi: Math.floor((ms % 3_600_000) / 60_000), s: Math.floor((ms % 60_000) / 1000), ms: ms % 1000 };
}

/** Clock time ± duration, wrapped to 0:00–23:59:59 with the number of days carried (+1, −1, +2…). */
export function addToClock(t: Hms, durMs: number): { time: Hms; days: number } {
  const total = toMs(t) + durMs;
  const days = Math.floor(total / DAY);
  return { time: fromMs(total - days * DAY), days };
}

/** Time from one clock time to the next; if `to` is earlier, it is taken as the next day (overnight). */
export function between(from: Hms, to: Hms): { ms: number; overnight: boolean } {
  const d = toMs(to) - toMs(from);
  return d < 0 ? { ms: d + DAY, overnight: true } : { ms: d, overnight: false };
}

/** "16:16:10" or "4:16:10 PM". */
export function fmtClock(t: Hms, h12 = false): string {
  const mm = String(t.mi).padStart(2, '0'), ss = String(t.s).padStart(2, '0');
  if (!h12) return `${String(t.h).padStart(2, '0')}:${mm}:${ss}`;
  return `${t.h % 12 || 12}:${mm}:${ss} ${t.h < 12 ? 'AM' : 'PM'}`;
}
