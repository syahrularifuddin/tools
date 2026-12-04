// Shared date/time helpers for the Date & time tools. Date + Intl only, no library.
// Civil dates ({y, m, d}, month 1–12) are counted as whole days since 1970-01-01 using
// UTC arithmetic, so DST never shifts a day count. Time zones go through Intl.DateTimeFormat.

export const DAY = 86_400_000;
export interface Ymd { y: number; m: number; d: number }
export interface Hms { h: number; mi: number; s: number; ms: number }
export type Wall = Ymd & Hms;

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const pad = (n: number, w = 2): string => (n < 0 ? '-' : '') + String(Math.abs(n)).padStart(w, '0');
export const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInMonth = (y: number, m: number): number => (m === 2 ? (isLeap(y) ? 29 : 28) : [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]);
export const daysInYear = (y: number): number => (isLeap(y) ? 366 : 365);

/** Milliseconds for a UTC wall time; works for years 0–99 and negative years too. */
export function utcMs(y: number, m: number, d: number, h = 0, mi = 0, s = 0, ms = 0): number {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  t.setUTCHours(h, mi, s, ms);
  return t.getTime();
}

export const toDays = (p: Ymd): number => Math.floor(utcMs(p.y, p.m, p.d) / DAY);
export function fromDays(n: number): Ymd {
  const t = new Date(n * DAY);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
/** 0 = Sunday … 6 = Saturday. 1970-01-01 was a Thursday. */
export const weekday = (days: number): number => (((days + 4) % 7) + 7) % 7;
/** ISO weekday: 1 = Monday … 7 = Sunday. */
export const isoWeekday = (days: number): number => ((weekday(days) + 6) % 7) + 1;
export const dayOfYear = (p: Ymd): number => toDays(p) - toDays({ y: p.y, m: 1, d: 1 }) + 1;

export const ymdStr = (p: Ymd): string => `${p.y < 0 || p.y > 9999 ? (p.y < 0 ? '-' : '+') + String(Math.abs(p.y)).padStart(6, '0') : pad(p.y, 4)}-${pad(p.m)}-${pad(p.d)}`;
export const hmsStr = (t: Hms, seconds = true): string => `${pad(t.h)}:${pad(t.mi)}${seconds ? ':' + pad(t.s) : ''}`;

/** "YYYY-MM-DD" (what <input type="date"> gives) → civil date, or null. */
export function parseYmd(str: string): Ymd | null {
  const m = /^\s*([+-]?\d{4,6})-(\d{1,2})-(\d{1,2})\s*$/.exec(str);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  return { y, m: mo, d };
}

/** "HH:MM", "HH:MM:SS" or "HH:MM:SS.sss" (24 h) → time of day, or null. */
export function parseHms(str: string): Hms | null {
  const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,3}))?)?\s*$/.exec(str);
  if (!m) return null;
  const t = { h: Number(m[1]), mi: Number(m[2]), s: Number(m[3] ?? 0), ms: Number((m[4] ?? '0').padEnd(3, '0')) };
  return t.h > 23 || t.mi > 59 || t.s > 59 ? null : t;
}

/** "YYYY-MM-DDTHH:MM[:SS]" (datetime-local) or with a space, or a date alone (midnight). */
export function parseWall(str: string): Wall | null {
  const parts = str.trim().split(/[T ]+/);
  if (parts.length > 2) return null; // "… +07:00" or "… UTC": not a bare wall time
  const [date, time] = parts;
  const p = parseYmd(date ?? '');
  if (!p) return null;
  const t = time ? parseHms(time) : { h: 0, mi: 0, s: 0, ms: 0 };
  return t ? { ...p, ...t } : null;
}

export const wallStr = (w: Wall, seconds = false): string => `${ymdStr(w)}T${hmsStr(w, seconds)}`;
/** A wall time as if it were UTC: handy for wall-clock arithmetic that ignores DST. */
export const wallMs = (w: Wall): number => utcMs(w.y, w.m, w.d, w.h, w.mi, w.s, w.ms);
export function fromWallMs(ms: number): Wall {
  const t = new Date(ms);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes(), s: t.getUTCSeconds(), ms: t.getUTCMilliseconds() };
}

/** Add calendar months; the day is clamped to the end of the month (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(p: Ymd, n: number): Ymd {
  const total = p.y * 12 + (p.m - 1) + n;
  const y = Math.floor(total / 12), m = total - y * 12 + 1;
  return { y, m, d: Math.min(p.d, daysInMonth(y, m)) };
}

export interface Ymdiff { sign: 1 | -1; years: number; months: number; days: number; h: number; mi: number; s: number; ms: number }

/**
 * Calendar difference a → b as years, months, days (+ time when given): the most whole months
 * such that a + months (clamped) ≤ b, then the remainder. Wall-clock based, so DST is ignored.
 */
export function diffCalendar(a: Wall, b: Wall): Ymdiff {
  let sign: 1 | -1 = 1;
  if (wallMs(b) < wallMs(a)) { [a, b] = [b, a]; sign = -1; }
  const at = (months: number) => { const p = addMonths(a, months); return utcMs(p.y, p.m, p.d, a.h, a.mi, a.s, a.ms); };
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  const bm = wallMs(b);
  while (months > 0 && at(months) > bm) months--;
  let rest = bm - at(months);
  const days = Math.floor(rest / DAY); rest -= days * DAY;
  const h = Math.floor(rest / 3_600_000); rest -= h * 3_600_000;
  const mi = Math.floor(rest / 60_000); rest -= mi * 60_000;
  const s = Math.floor(rest / 1000);
  return { sign, years: Math.floor(months / 12), months: months % 12, days, h, mi, s, ms: rest - s * 1000 };
}

/** ISO 8601 week date: weeks start Monday, week 1 contains the year's first Thursday. */
export function isoWeek(p: Ymd): { year: number; week: number; day: number } {
  const days = toDays(p), day = isoWeekday(days);
  const thursday = days - day + 4;
  const year = fromDays(thursday).y;
  return { year, week: Math.floor((thursday - toDays({ y: year, m: 1, d: 1 })) / 7) + 1, day };
}
/** Day number (since 1970) of the Monday of ISO week `week` of ISO year `year`. */
export function isoWeekMonday(year: number, week: number): number {
  const jan4 = toDays({ y: year, m: 1, d: 4 });
  return jan4 - (isoWeekday(jan4) - 1) + (week - 1) * 7;
}
export const isoWeeksInYear = (year: number): number => isoWeek({ y: year, m: 12, d: 28 }).week;

/** "1 year", "3 days". */
export const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`;
/** "2 years, 3 months, 4 days" (time parts added when non-zero and `time` is set). */
export function ymdText(c: Ymdiff, time = false): string {
  const parts = [plural(c.years, 'year'), plural(c.months, 'month'), plural(c.days, 'day')];
  if (time) parts.push(plural(c.h, 'hour'), plural(c.mi, 'minute'));
  return parts.join(', ');
}

// ---------- working days ----------

/** Weekend as a set of weekday numbers (0 = Sunday). */
export type Weekend = ReadonlySet<number>;
export const SAT_SUN: Weekend = new Set([0, 6]);

/** Working days in [from, to) (day numbers), skipping weekend days and holiday day numbers. */
export function countWorkdays(from: number, to: number, weekend: Weekend = SAT_SUN, holidays: ReadonlySet<number> = new Set()): number {
  if (to <= from) return 0;
  const perWeek = 7 - weekend.size;
  const span = to - from, weeks = Math.floor(span / 7);
  let n = weeks * perWeek;
  for (let d = from + weeks * 7; d < to; d++) if (!weekend.has(weekday(d))) n++;
  for (const h of holidays) if (h >= from && h < to && !weekend.has(weekday(h))) n--;
  return n;
}

/**
 * Move `n` working days from `start` (negative = backwards). The start day itself is not counted,
 * so Friday + 1 = Monday. Returns null if no day of the week is a working day.
 */
export function addWorkdays(start: number, n: number, weekend: Weekend = SAT_SUN, holidays: ReadonlySet<number> = new Set()): number | null {
  if (weekend.size >= 7) return null;
  const step = n < 0 ? -1 : 1;
  let d = start, left = Math.abs(n);
  // ponytail: day-by-day walk; fine up to the 100 000-day cap the tools enforce.
  while (left > 0) { d += step; if (!weekend.has(weekday(d)) && !holidays.has(d)) left--; }
  return d;
}

// ---------- time zones ----------

const FALLBACK_ZONES = [
  'UTC', 'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi', 'America/Anchorage', 'America/Bogota',
  'America/Chicago', 'America/Denver', 'America/Halifax', 'America/Los_Angeles', 'America/Mexico_City', 'America/New_York',
  'America/Phoenix', 'America/Sao_Paulo', 'America/St_Johns', 'America/Toronto', 'Asia/Bangkok', 'Asia/Dhaka', 'Asia/Dubai',
  'Asia/Hong_Kong', 'Asia/Jakarta', 'Asia/Jayapura', 'Asia/Karachi', 'Asia/Kathmandu', 'Asia/Kolkata', 'Asia/Makassar',
  'Asia/Manila', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Tehran', 'Asia/Tokyo', 'Atlantic/Reykjavik',
  'Australia/Adelaide', 'Australia/Brisbane', 'Australia/Perth', 'Australia/Sydney', 'Europe/Amsterdam', 'Europe/Berlin',
  'Europe/Istanbul', 'Europe/London', 'Europe/Madrid', 'Europe/Moscow', 'Europe/Paris', 'Pacific/Auckland', 'Pacific/Honolulu',
];

let zoneCache: string[] | undefined;
/** Every IANA zone the browser knows, with UTC first. */
export function zones(): string[] {
  if (zoneCache) return zoneCache;
  let z: string[] = [];
  try { z = Intl.supportedValuesOf('timeZone'); } catch { /* old engine */ }
  if (!z.length) z = FALLBACK_ZONES;
  return (zoneCache = ['UTC', ...z.filter((x) => x !== 'UTC')]);
}

export function localZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
}

const dtfs = new Map<string, Intl.DateTimeFormat>();
function dtf(tz: string): Intl.DateTimeFormat {
  let f = dtfs.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
    });
    dtfs.set(tz, f);
  }
  return f;
}

/** True for any zone id Intl accepts (case-insensitive, aliases included). */
export function isZone(tz: string): boolean {
  if (!tz || !tz.trim()) return false;
  try { dtf(tz); return true; } catch { return false; }
}

/** Canonical spelling of a zone id ("asia/jakarta" → "Asia/Jakarta"); assumes isZone(tz). */
export const canonZone = (tz: string): string => dtf(tz.trim()).resolvedOptions().timeZone;

/** Wall-clock fields of an instant in a zone. */
export function wallAt(tz: string, ms: number): Wall {
  const p: Record<string, string> = {};
  for (const x of dtf(tz).formatToParts(ms)) p[x.type] = x.value;
  const yr = Number(p.year);
  return {
    y: p.era === 'BC' || p.era === 'B' ? 1 - yr : yr, m: Number(p.month), d: Number(p.day),
    h: Number(p.hour) % 24, mi: Number(p.minute), s: Number(p.second), ms: ((ms % 1000) + 1000) % 1000,
  };
}

/** UTC offset of a zone at an instant, in ms (positive east of Greenwich). */
export const offsetMs = (tz: string, ms: number): number => wallMs(wallAt(tz, ms)) - ms;

export interface Resolved { ms: number; status: 'ok' | 'gap' | 'overlap'; alt?: number }

/**
 * Wall time in a zone → instant. Around DST changes a wall time can happen twice (overlap: the
 * earlier one is chosen, `alt` is the later) or not at all (gap: moved forward by the gap length,
 * using the offset from before the change). Same rule as Temporal's "compatible" disambiguation.
 */
export function zonedToUtc(tz: string, w: Wall): Resolved {
  const local = wallMs(w);
  const offs = new Set([offsetMs(tz, local - DAY), offsetMs(tz, local), offsetMs(tz, local + DAY)]);
  const hits = [...new Set([...offs].map((o) => local - o))].filter((ms) => wallMs(wallAt(tz, ms)) === local).sort((a, b) => a - b);
  if (hits.length === 1) return { ms: hits[0], status: 'ok' };
  if (hits.length > 1) return { ms: hits[0], status: 'overlap', alt: hits[hits.length - 1] };
  return { ms: local - offsetMs(tz, local - DAY), status: 'gap' };
}

/** "+07:00", "-05:00", "+05:45". `sep` "" gives "+0700". Rounded to the minute. */
export function offsetStr(off: number, sep = ':'): string {
  const m = Math.round(off / 60_000), a = Math.abs(m);
  return `${m < 0 ? '-' : '+'}${pad(Math.floor(a / 60))}${sep}${pad(a % 60)}`;
}
/** "UTC+07:00" for display, with a real minus sign. */
export const utcLabel = (off: number): string => `UTC${offsetStr(off).replace('-', '−')}`;

/** True when the zone is on daylight saving time at this instant (offset above the year's lowest). */
export function isDst(tz: string, ms: number): boolean {
  const y = wallAt(tz, ms).y;
  const std = Math.min(offsetMs(tz, utcMs(y, 1, 1)), offsetMs(tz, utcMs(y, 7, 1)));
  return offsetMs(tz, ms) > std;
}

/** Last path part with spaces: "America/New_York" → "New York". */
export const cityName = (tz: string): string => (tz.split('/').pop() ?? tz).replace(/_/g, ' ');

/** Zone name like "Eastern Standard Time" in a locale, or "" if unavailable. */
export function zoneLongName(tz: string, ms: number, loc = 'en-US'): string {
  try {
    return new Intl.DateTimeFormat(loc, { timeZone: tz, timeZoneName: 'long' }).formatToParts(ms).find((p) => p.type === 'timeZoneName')?.value ?? '';
  } catch { return ''; }
}

/** ISO 8601 with the zone's offset: 2024-03-10T14:30:00+07:00 (milliseconds optional). */
export function isoInZone(ms: number, tz: string, withMs = false): string {
  const w = wallAt(tz, ms);
  return `${ymdStr(w)}T${hmsStr(w)}${withMs ? '.' + pad(w.ms, 3) : ''}${offsetStr(offsetMs(tz, ms))}`;
}

/** RFC 2822 / RFC 5322 date: "Sun, 10 Mar 2024 14:30:00 +0700". */
export function rfc2822(ms: number, tz: string): string {
  const w = wallAt(tz, ms);
  return `${WEEKDAYS[weekday(toDays(w))].slice(0, 3)}, ${pad(w.d)} ${MONTHS[w.m - 1].slice(0, 3)} ${pad(w.y, 4)} ${hmsStr(w)} ${offsetStr(offsetMs(tz, ms), '')}`;
}

/** Locale-formatted date and time in a zone, or "—" if out of range. */
export function fmtDateTime(ms: number, tz: string, loc = 'en-US', opts: Intl.DateTimeFormatOptions = { dateStyle: 'full', timeStyle: 'long' }): string {
  try { return new Intl.DateTimeFormat(loc, { ...opts, timeZone: tz }).format(ms); } catch { return '—'; }
}

/** Locale-formatted civil date (no zone involved). */
export function fmtYmd(p: Ymd, loc = 'en-US', opts: Intl.DateTimeFormatOptions = { dateStyle: 'full' }): string {
  try { return new Intl.DateTimeFormat(loc, { ...opts, timeZone: 'UTC' }).format(toDays(p) * DAY); } catch { return '—'; }
}

/** Largest valid Date value: ±8.64e15 ms. */
export const MAX_MS = 8.64e15;
