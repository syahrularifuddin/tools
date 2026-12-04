export const KM_PER_MI = 1.609344;
export type Unit = 'km' | 'mi';
export type Solve = 'pace' | 'time' | 'distance';

export const unitKm = (u: Unit) => (u === 'mi' ? KM_PER_MI : 1);

export const races = [
  { id: '5k', label: '5K', km: 5 },
  { id: '10k', label: '10K', km: 10 },
  { id: 'half', label: 'Half marathon', km: 21.0975 },
  { id: 'marathon', label: 'Marathon', km: 42.195 },
] as const;

/**
 * Parse "h:mm:ss", "m:ss" or a plain number of minutes into seconds.
 * The last part may have decimals ("4:05.5"). Returns NaN for junk.
 */
export function parseDuration(text: string): number {
  const t = text.trim().replace(/,/g, '.');
  if (!t) return NaN;
  const parts = t.split(':');
  if (parts.length > 3 || !parts.every((p, i) => (i === parts.length - 1 ? /^\d+(\.\d+)?$/ : /^\d+$/).test(p))) return NaN;
  const n = parts.map(Number);
  if (n.length === 1) return n[0] * 60;
  if (n.slice(1).some((x) => x >= 60)) return NaN;
  return n.reduce((acc, x) => acc * 60 + x, 0);
}

/** Seconds as "h:mm:ss" or "m:ss", rounded to the nearest second. */
export function fmtDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  const s = Math.round(sec);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const pad = (x: number) => String(x).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
}

export interface Known { km: number; sec: number; secPerKm: number }

/** Fill in the missing one of distance, time and pace (per km). */
export function solve(mode: Solve, k: Known): Known {
  if (mode === 'pace') return { ...k, secPerKm: k.sec / k.km };
  if (mode === 'time') return { ...k, sec: k.km * k.secPerKm };
  return { ...k, km: k.sec / k.secPerKm };
}

export function validate(mode: Solve, k: Known): string | null {
  const need = { pace: ['km', 'sec'], time: ['km', 'secPerKm'], distance: ['sec', 'secPerKm'] }[mode] as (keyof Known)[];
  const names = { km: 'distance', sec: 'time', secPerKm: 'pace' };
  for (const key of need) if (!Number.isFinite(k[key]) || k[key] <= 0) return `Enter a ${names[key]} greater than zero.`;
  const r = solve(mode, k);
  if (r.km > 1000) return 'Keep the distance under 1,000 km.';
  if (r.sec > 1000 * 3600) return 'Keep the time under 1,000 hours.';
  if (r.secPerKm < 60) return 'That is faster than 1:00 per km. Check the numbers.';
  return null;
}

/** Riegel's formula: T2 = T1 × (D2 / D1)^1.06. */
export const riegel = (t1: number, d1: number, d2: number) => t1 * (d2 / d1) ** 1.06;

/** Cumulative split times every `step` km, with a final partial split. Capped at `max` rows. */
export function splits(km: number, secPerKm: number, step: number, max = 200): { at: number; sec: number }[] {
  const rows: { at: number; sec: number }[] = [];
  const whole = Math.floor(km / step + 1e-9);
  for (let i = 1; i <= Math.min(whole, max); i++) rows.push({ at: i, sec: i * step * secPerKm });
  const rest = km / step - whole;
  if (rest > 1e-6 && whole < max) rows.push({ at: km / step, sec: km * secPerKm });
  return rows;
}
