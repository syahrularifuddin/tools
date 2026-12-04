// Countdown maths. The end is a wall-clock timestamp; what's left is always endAt − now.

const pad = (n: number) => String(n).padStart(2, '0');

/** Remaining ms → "mm:ss" or "h:mm:ss", rounded up so "00:00" appears only at the end. */
export function formatCountdown(ms: number): string {
  const t = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export const MAX_MS = 100 * 3600 * 1000 - 1000; // 99:59:59

/** Hours, minutes, seconds (any may overflow, e.g. 90 minutes) → ms, or an error message. */
export function durationMs(h: number, m: number, s: number): { ms: number; error: string } {
  if (![h, m, s].every((x) => Number.isFinite(x) && x >= 0)) return { ms: 0, error: 'Use positive numbers.' };
  const ms = Math.round((h * 3600 + m * 60 + s) * 1000);
  if (ms < 1000) return { ms: 0, error: 'Set at least one second.' };
  if (ms > MAX_MS) return { ms: 0, error: 'Keep it under 100 hours.' };
  return { ms, error: '' };
}

export const remaining = (endAt: number, now: number) => Math.max(0, endAt - now);
