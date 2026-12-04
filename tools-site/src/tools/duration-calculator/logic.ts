// Durations are kept as whole milliseconds.
const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H;
const UNIT_MS: Record<string, number> = { w: 7 * D, d: D, h: H, m: M, s: S, ms: 1 };

function unitKey(u: string): string | null {
  const x = u.toLowerCase();
  if (x === 'ms' || /^(millis?|milliseconds?|msecs?)$/.test(x)) return 'ms';
  if (/^(w|wks?|weeks?)$/.test(x)) return 'w';
  if (/^(d|days?)$/.test(x)) return 'd';
  if (/^(h|hrs?|hours?)$/.test(x)) return 'h';
  if (/^(m|mins?|minutes?)$/.test(x)) return 'm';
  if (/^(s|secs?|seconds?)$/.test(x)) return 's';
  return null;
}

const num = (s: string) => Number(s.replace(',', '.'));

/** ISO 8601 duration (PnWnDTnHnMnS) → ms. Years and months are refused: they have no fixed length. */
export function parseIso(str: string): number | { error: string } {
  const m = /^P(?:(\d+(?:[.,]\d+)?)Y)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)W)?(?:(\d+(?:[.,]\d+)?)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i.exec(str);
  if (!m || /^PT?$/i.test(str) || /T$/i.test(str)) return { error: `"${str}" is not an ISO 8601 duration` };
  if (m[1] || m[2]) return { error: 'Years and months have no fixed length; use weeks, days or hours' };
  const [w, d, h, mi, s] = [m[3], m[4], m[5], m[6], m[7]].map((x) => (x ? num(x) : 0));
  return Math.round(w * UNIT_MS.w + d * D + h * H + mi * M + s * S);
}

/**
 * One duration: "1:30" (h:m), "1:30:15" (h:m:s), "1h 30m", "90 min", "1.5h", "2d 3h",
 * or ISO "PT1H30M". A leading "-" makes it negative.
 */
export function parseDuration(raw: string): number | { error: string } {
  let s = raw.trim().replace(/^[−–]/, '-');
  let sign = 1;
  if (s.startsWith('-')) { sign = -1; s = s.slice(1).trim(); } else if (s.startsWith('+')) s = s.slice(1).trim();
  if (!s) return { error: 'Empty duration' };
  let ms: number | { error: string };
  if (/^P/i.test(s)) ms = parseIso(s.toUpperCase());
  else if (/^\d+:/.test(s)) {
    const m = /^(\d+):(\d{1,2})(?::(\d{1,2}(?:[.,]\d+)?))?$/.exec(s);
    if (!m || num(m[2]) > 59 || (m[3] && num(m[3]) >= 60)) return { error: `"${raw.trim()}": use h:mm or h:mm:ss with minutes and seconds under 60` };
    ms = Math.round(num(m[1]) * H + num(m[2]) * M + (m[3] ? num(m[3]) : 0) * S);
  } else if (/^\d+(?:[.,]\d+)?$/.test(s)) {
    return { error: `"${raw.trim()}": add a unit, like ${s}m or ${s}h` };
  } else {
    const re = /(\d+(?:[.,]\d+)?)\s*([a-z]+)[\s,]*/giy;
    let total = 0, end = 0, m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      const k = unitKey(m[2]);
      if (!k) return { error: `"${m[2]}" is not a unit; use d, h, m, s or ms` };
      total += num(m[1]) * UNIT_MS[k];
      end = re.lastIndex;
    }
    if (end !== s.length || end === 0) return { error: `Could not read "${raw.trim()}"` };
    ms = Math.round(total);
  }
  return typeof ms === 'number' ? sign * ms : ms;
}

export interface Line { raw: string; ms?: number; error?: string }

/** Sum one duration per line; blank lines are skipped. */
export function sumLines(text: string): { total: number; lines: Line[]; errors: Line[] } {
  const lines: Line[] = text.split(/\r?\n/).filter((l) => l.trim()).map((raw) => {
    const r = parseDuration(raw);
    return typeof r === 'number' ? { raw, ms: r } : { raw, error: r.error };
  });
  return { total: lines.reduce((t, l) => t + (l.ms ?? 0), 0), lines, errors: lines.filter((l) => l.error) };
}

const two = (n: number) => String(n).padStart(2, '0');
const fracSec = (ms: number) => (ms % 1000 ? '.' + String(ms % 1000).padStart(3, '0').replace(/0+$/, '') : '');

/** 95400000 → "26:30:00"; negative → "-0:30:00"; milliseconds kept as a fraction. */
export function formatHms(ms: number): string {
  const a = Math.abs(ms);
  return `${ms < 0 ? '-' : ''}${Math.floor(a / H)}:${two(Math.floor((a % H) / M))}:${two(Math.floor((a % M) / S))}${fracSec(a)}`;
}

/** Days/hours/minutes/seconds parts of the absolute value. */
export function parts(ms: number) {
  const a = Math.abs(ms);
  return { d: Math.floor(a / D), h: Math.floor((a % D) / H), m: Math.floor((a % H) / M), s: Math.floor((a % M) / S), ms: a % S };
}

/** ISO 8601 duration, normalised: "P1DT2H30M" (withDays) or "PT26H30M". Zero is "PT0S". */
export function toIso(ms: number, withDays = true): string {
  const p = parts(ms);
  const hours = withDays ? p.h : p.h + p.d * 24;
  const date = withDays && p.d ? `${p.d}D` : '';
  const sec = p.s || p.ms ? `${p.s}${fracSec(p.ms)}S` : '';
  const time = `${hours ? hours + 'H' : ''}${p.m ? p.m + 'M' : ''}${sec}`;
  const body = date || time ? `P${date}${time ? 'T' + time : ''}` : 'PT0S';
  return (ms < 0 ? '-' : '') + body;
}
