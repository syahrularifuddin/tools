// Descriptive statistics for a pasted list. Shared by average-calculator.
import { parseNum } from '../../lib/num';

/** The locale's decimal mark ("." or ","). */
export function decimalSep(loc: string): string {
  return new Intl.NumberFormat(loc).formatToParts(1.5).find((p) => p.type === 'decimal')?.value ?? '.';
}

const GROUPED = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/;

/**
 * Split pasted text into numbers. Separators: white space, new lines, ";" and, in
 * decimal-point locales, ",". In decimal-comma locales "1,5" is one number and only
 * a comma followed by a space separates. Each token goes through parseNum.
 * Thousands grouping: when the list is separated by spaces, new lines or ";", a token
 * like 1,000 or 12,345.6 (groups of exactly 3 digits) is one number; "1,2,3" is still three.
 */
export function parseList(text: string, loc: string): { values: number[]; bad: string[] } {
  let tokens: string[];
  if (decimalSep(loc) === ',') tokens = text.split(/[\s;]+|,(?=\s|$)/);
  else {
    const spaced = /[\s;]/.test(text.trim());
    tokens = text.split(/[\s;]+/).flatMap((t) => {
      const u = t.replace(/,+$/, '');
      return spaced && GROUPED.test(u) ? [u] : t.split(',');
    });
  }
  const values: number[] = [], bad: string[] = [];
  for (const t of tokens) {
    if (!t) continue;
    const v = parseNum(t, loc);
    if (Number.isFinite(v)) values.push(v); else bad.push(t);
  }
  return { values, bad };
}

/** Neumaier compensated sum: long lists of decimals keep full precision. */
export function sum(xs: number[]): number {
  let s = 0, c = 0;
  for (const x of xs) {
    const t = s + x;
    c += Math.abs(s) >= Math.abs(x) ? s - t + x : x - t + s;
    s = t;
  }
  return s + c;
}

/** Percentile by linear interpolation between closest ranks (Excel PERCENTILE.INC). p in [0, 1]. */
export function quantile(sorted: number[], p: number): number {
  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  return lo + 1 < sorted.length ? sorted[lo] + (h - lo) * (sorted[lo + 1] - sorted[lo]) : sorted[lo];
}

export interface Stats {
  n: number; sum: number; mean: number; median: number; min: number; max: number; range: number;
  /** Most frequent values; empty when every value occurs once. */
  modes: number[]; modeCount: number;
  varS: number; varP: number; sdS: number; sdP: number;
  q1: number; q3: number; iqr: number; lowFence: number; highFence: number; outliers: number[];
  /** Adjusted Fisher–Pearson skewness (Excel SKEW); NaN when n < 3 or all values are equal. */
  skew: number;
  /** NaN unless every value is positive. */
  geo: number; harm: number;
  sorted: number[];
}

export function describe(xs: number[]): Stats {
  const n = xs.length;
  const sorted = [...xs].sort((a, b) => a - b);
  // Welford's online algorithm for a numerically stable variance.
  let mean = 0, m2 = 0, k = 0;
  for (const x of xs) {
    k++;
    const d = x - mean;
    mean += d / k;
    m2 += d * (x - mean);
  }
  const total = sum(xs);
  const varP = m2 / n, varS = n > 1 ? m2 / (n - 1) : NaN;
  const sdS = Math.sqrt(varS);

  const counts = new Map<number, number>();
  let modeCount = 0;
  for (const x of sorted) { const c = (counts.get(x) ?? 0) + 1; counts.set(x, c); if (c > modeCount) modeCount = c; }
  const modes = modeCount > 1 ? [...counts].filter(([, c]) => c === modeCount).map(([v]) => v) : [];

  const q1 = quantile(sorted, 0.25), q3 = quantile(sorted, 0.75), iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr, highFence = q3 + 1.5 * iqr;

  let skew = NaN;
  if (n >= 3 && sdS > 0) {
    let s3 = 0;
    for (const x of xs) s3 += ((x - mean) / sdS) ** 3;
    skew = (n / ((n - 1) * (n - 2))) * s3;
  }
  const positive = sorted[0] > 0;
  return {
    n, sum: total, mean: total / n, median: quantile(sorted, 0.5), min: sorted[0], max: sorted[n - 1], range: sorted[n - 1] - sorted[0],
    modes, modeCount, varS, varP, sdS, sdP: Math.sqrt(varP),
    q1, q3, iqr, lowFence, highFence, outliers: sorted.filter((x) => x < lowFence || x > highFence),
    skew,
    geo: positive ? Math.exp(sum(xs.map(Math.log)) / n) : NaN,
    harm: positive ? n / sum(xs.map((x) => 1 / x)) : NaN,
    sorted,
  };
}

export const MAX_VALUES = 100_000;

/** Junk tokens are skipped (see `ignored`); only an empty or oversized list is an error. */
export function validate(p: { values: number[]; bad: string[] }): string | null {
  if (!p.values.length) return 'Enter some numbers.';
  if (p.values.length > MAX_VALUES) return `Up to ${MAX_VALUES.toLocaleString('en')} values.`;
  return null;
}

export function ignored(bad: string[]): string {
  return bad.length ? `Ignored ${bad.length === 1 ? 'one entry' : `${bad.length} entries`} that ${bad.length === 1 ? 'is' : 'are'} not numbers: ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''}` : '';
}

/** Percentile rank of x in percent: (values below + half of values equal) / n × 100 (mid-rank definition). */
export function percentRank(sorted: number[], x: number): number {
  let below = 0, equal = 0;
  for (const v of sorted) { if (v < x) below++; else if (v === x) equal++; }
  return ((below + equal / 2) / sorted.length) * 100;
}
