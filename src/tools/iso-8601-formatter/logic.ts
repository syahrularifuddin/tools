import {
  MONTHS, WEEKDAYS, MAX_MS, dayOfYear, fromWallMs, hmsStr, isoWeek, offsetMs, offsetStr, pad, parseHms, parseWall, parseYmd, wallMs, rfc2822, toDays, wallAt, weekday, ymdStr, zonedToUtc,
} from '../date-difference/dates';
import { parseTimestamp, UNIT_NAMES } from '../timestamp-converter/logic';

export type Parsed = { ms: number; note: string } | { error: string };

/**
 * Read a date-time typed or pasted by the user:
 * "now"; a Unix timestamp (unit guessed by length); "YYYY-MM-DD[THH:MM[:SS]]" without an offset (a clock
 * time in `tz`); anything with Z or an offset; else whatever Date.parse accepts (RFC 2822, "Mar 10 2024 …"),
 * also read in `tz` unless it names a zone.
 */
export function parseAny(input: string, tz: string, now: number): Parsed {
  const s = input.trim();
  if (!s) return { error: 'Enter a date and time, or "now"' };
  if (/^now$/i.test(s)) return { ms: now, note: 'The current time' };
  const basic = /^(\d{4})(\d{2})(\d{2})$/.exec(s); // ISO basic date, 20240310
  const basicYmd = basic && parseYmd(`${basic[1]}-${basic[2]}-${basic[3]}`);
  if (basicYmd) {
    const z = zonedToUtc(tz, { ...basicYmd, h: 0, mi: 0, s: 0, ms: 0 });
    return { ms: z.ms, note: `Read as a basic ISO date, midnight in ${tz}` };
  }
  if (/^[+-]?\d{5,}(\.\d+)?$/.test(s)) {
    const t = parseTimestamp(s);
    return 'error' in t ? t : { ms: t.ms, note: `Read as a Unix timestamp in ${UNIT_NAMES[t.unit]}` };
  }
  const w = parseWall(s);
  if (w) {
    const z = zonedToUtc(tz, w);
    const note = z.status === 'gap' ? 'That clock time is skipped by a DST change; moved forward by the gap.'
      : z.status === 'overlap' ? 'That clock time happens twice (clocks go back); using the first.' : `Read as a clock time in ${tz}`;
    return { ms: z.ms, note };
  }
  // Date and time with an explicit zone, space or T separated: "2024-03-10 14:30 +07:00", "… 14:30:00 -0500", "… UTC".
  const z = /^(\S+?)[T ]+(\S+?)\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2})$/i.exec(s);
  const zd = z && parseYmd(z[1]), zt = z && parseHms(z[2]);
  if (z && zd && zt) {
    const o = /^[+-]/.test(z[3]) ? (z[3][0] === '-' ? -1 : 1) * (Number(z[3].slice(1, 3)) * 60 + Number(z[3].slice(-2))) : 0;
    return { ms: wallMs({ ...zd, ...zt }) - o * 60000, note: 'Read with the zone written in the text' };
  }
  const ms = Date.parse(s);
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_MS) return { error: 'Could not read that date. Try 2024-03-10 14:30 or 2024-03-10T14:30:00Z.' };
  const hasZone = /(z|gmt|utc|[+-]\d{2}:?\d{2})\s*$/i.test(s) || /\b(gmt|utc|[ecmp][sd]t)\b/i.test(s);
  if (hasZone) return { ms, note: 'Read with the zone written in the text' };
  // No zone in the text: Date.parse read it in the browser zone (or UTC for "2024", "2024-03").
  // Take its clock fields and read them in `tz` instead, like every other zoneless form.
  const d = new Date(ms), utc = /^[+-]?\d{4,6}(-\d{2})?$/.test(s);
  const pw = utc ? fromWallMs(ms) : { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), s: d.getSeconds(), ms: d.getMilliseconds() };
  return { ms: zonedToUtc(tz, pw).ms, note: `Read as a clock time in ${tz}` };
}

const fracMs = (ms: number) => ((ms % 1000) + 1000) % 1000;

/** The standard representations of one instant, with wall-clock parts taken in `tz`. */
export function formats(ms: number, tz: string): { label: string; value: string }[] {
  const w = wallAt(tz, ms), off = offsetMs(tz, ms), wk = isoWeek(w);
  const frac = fracMs(ms) ? '.' + pad(fracMs(ms), 3) : '';
  const basicDate = ymdStr(w).replace(/-/g, '');
  const u = wallAt('UTC', ms), iso = `${ymdStr(w)}T${hmsStr(w)}${frac}${offsetStr(off)}`;
  return [
    { label: 'ISO 8601', value: iso },
    { label: 'ISO 8601 UTC', value: new Date(ms).toISOString() },
    { label: 'ISO 8601 basic', value: `${basicDate}T${hmsStr(w).replace(/:/g, '')}${offsetStr(off, '')}` },
    { label: 'ISO basic UTC', value: `${ymdStr(u).replace(/-/g, '')}T${hmsStr(u).replace(/:/g, '')}Z` },
    { label: 'ISO week date', value: `${pad(wk.year, 4)}-W${pad(wk.week)}-${wk.day}` },
    { label: 'ISO ordinal date', value: `${pad(w.y, 4)}-${pad(dayOfYear(w), 3)}` },
    { label: 'RFC 3339', value: iso },
    { label: 'RFC 2822', value: rfc2822(ms, tz) },
    { label: 'HTTP date', value: new Date(ms).toUTCString() },
    { label: 'SQL datetime', value: `${ymdStr(w)} ${hmsStr(w)}` },
    { label: 'Unix seconds', value: String(Math.floor(ms / 1000)) },
    { label: 'Unix ms', value: String(ms) },
  ];
}

const TOKEN = /\[([^\]]*)]|YYYY|YY|MMMM|MMM|MM|M|DDDD|DD|D|dddd|ddd|d|HH|H|hh|h|mm|m|ss|s|SSS|A|a|ZZ|Z|WW|W|X|x/g;
export const PATTERN_TOKENS = TOKEN.source.split('|').slice(1).join(' ');

/** Format with moment-style tokens. Text in [brackets] is kept as is. English names. */
export function formatPattern(ms: number, tz: string, pattern: string): string {
  const w = wallAt(tz, ms), off = offsetMs(tz, ms), dow = weekday(toDays(w)), h12 = w.h % 12 || 12;
  const map: Record<string, () => string> = {
    YYYY: () => pad(w.y, 4), YY: () => pad(((w.y % 100) + 100) % 100), MMMM: () => MONTHS[w.m - 1], MMM: () => MONTHS[w.m - 1].slice(0, 3),
    MM: () => pad(w.m), M: () => String(w.m), DDDD: () => pad(dayOfYear(w), 3), DD: () => pad(w.d), D: () => String(w.d),
    dddd: () => WEEKDAYS[dow], ddd: () => WEEKDAYS[dow].slice(0, 3), d: () => String(dow),
    HH: () => pad(w.h), H: () => String(w.h), hh: () => pad(h12), h: () => String(h12), mm: () => pad(w.mi), m: () => String(w.mi),
    ss: () => pad(w.s), s: () => String(w.s), SSS: () => pad(w.ms, 3), A: () => (w.h < 12 ? 'AM' : 'PM'), a: () => (w.h < 12 ? 'am' : 'pm'),
    Z: () => offsetStr(off), ZZ: () => offsetStr(off, ''), WW: () => pad(isoWeek(w).week), W: () => String(isoWeek(w).week),
    X: () => String(Math.floor(ms / 1000)), x: () => String(ms),
  };
  return pattern.replace(TOKEN, (tok, lit: string | undefined) => (lit !== undefined ? lit : map[tok]()));
}
