// Locale-aware number parsing and formatting. All tools go through these helpers.
import { getSettings } from './storage';

let cached: string | undefined;

/** Active number locale: the Settings choice, else the browser's. "en-US" during prerender. */
export function locale(): string {
  if (cached) return cached;
  if (typeof window === 'undefined') return 'en-US';
  const s = getSettings().locale;
  cached = s && s !== 'auto' ? s : navigator.language || 'en-US';
  try { new Intl.NumberFormat(cached); } catch { cached = 'en-US'; }
  return cached;
}

export function resetLocaleCache(): void { cached = undefined; }

// Creating an Intl.NumberFormat costs far more than formatting with one, and pasted lists or long
// tables parse/format thousands of numbers per keystroke: keep one per locale + options.
const formats = new Map<string, Intl.NumberFormat>();
function nf(opts: Intl.NumberFormatOptions = {}, loc = locale()): Intl.NumberFormat {
  const key = loc + JSON.stringify(opts);
  let f = formats.get(key);
  if (!f) formats.set(key, (f = new Intl.NumberFormat(loc, opts)));
  return f;
}

const seps = new Map<string, { group: string; decimal: string }>();
function separators(loc = locale()) {
  let s = seps.get(loc);
  if (!s) {
    const parts = nf({}, loc).formatToParts(12345.6);
    s = {
      group: parts.find((p) => p.type === 'group')?.value ?? ',',
      decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
    };
    seps.set(loc, s);
  }
  return s;
}

/**
 * Parse user text into a number. Accepts the locale's separators, plain "1234.5",
 * spaces/underscores/apostrophes as grouping, a leading +/-, exponent notation, and
 * a trailing "%". Returns NaN for junk or empty input.
 */
export function parseNum(input: string | number | null | undefined, loc = locale()): number {
  if (typeof input === 'number') return input;
  if (input == null) return NaN;
  let s = String(input).trim().replace(/[\s  _']/g, '').replace(/[−–]/g, '-').replace(/%$/, '');
  if (s === '' || s === '-' || s === '+') return NaN;
  const { group, decimal } = separators(loc);
  if (decimal === ',') {
    // "1.234,5" -> "1234.5"; but "1.5" with no comma stays a decimal point if it has 1–2 or 4+ digits after
    if (s.includes(',')) s = s.split(group).join('').replace(',', '.');
    else if (/^[-+]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.split('.').join('');
  } else {
    s = s.split(group).join('');
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
  return Number(s);
}

/** Round away binary noise: 0.1+0.2 -> 0.3. Keeps 15 significant digits. */
export function clean(n: number): number {
  if (!Number.isFinite(n) || n === 0) return n === 0 ? 0 : n;
  return Number(n.toPrecision(15));
}

export interface FmtOpts { max?: number; min?: number; group?: boolean; compact?: boolean }

/** Format a number for display. Never returns "NaN"/"Infinity": those become "—". */
export function fmt(n: number, { max = 6, min = 0, group = true, compact = false }: FmtOpts = {}): string {
  if (!Number.isFinite(n)) return '—';
  const v = clean(n);
  const abs = Math.abs(v);
  if (!compact && abs !== 0 && (abs >= 1e21 || abs < 1e-6)) return fmtSci(v);
  return nf({
    maximumFractionDigits: Math.max(min, max), minimumFractionDigits: min, useGrouping: group,
    notation: compact ? 'compact' : 'standard',
  }).format(Object.is(v, -0) ? 0 : v);
}

/** Scientific notation like 1.23 × 10^25, as plain text "1.23e+25" style but locale digits. */
export function fmtSci(n: number, digits = 6): string {
  if (!Number.isFinite(n)) return '—';
  return nf({ notation: 'scientific', maximumSignificantDigits: digits }).format(n);
}

/** Number for an input box: locale decimal, no grouping. */
export function fmtInput(n: number, max = 10): string {
  return fmt(n, { max, group: false });
}

export function fmtPercent(fraction: number, max = 2): string {
  if (!Number.isFinite(fraction)) return '—';
  return nf({ style: 'percent', maximumFractionDigits: max }).format(clean(fraction));
}

export function fmtInt(n: number | bigint): string {
  if (typeof n === 'number' && !Number.isFinite(n)) return '—';
  return nf({ maximumFractionDigits: 0 }).format(n as number);
}

/**
 * Format with significant digits (for unit conversions, scientific results).
 * Switches to scientific notation outside 1e-6..1e15.
 */
export function fmtSig(n: number, sig = 10): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) return fmtSci(n, sig);
  const v = Number(n.toPrecision(Math.min(sig, 15)));
  return nf({ maximumSignificantDigits: Math.min(sig, 21), useGrouping: true }).format(v);
}
