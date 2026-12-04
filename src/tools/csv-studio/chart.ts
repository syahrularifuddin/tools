// Chart data from a table: grouped bars/pie, histogram bins, line series and scatter points.
import { cellType, isNumeric, columnType, key, type Table } from './logic';

export type ChartKind = 'bar' | 'line' | 'histogram' | 'scatter' | 'pie';
export type Agg = 'count' | 'sum' | 'mean';

export interface Bars { labels: string[]; values: number[]; others: number }

/** Group rows by `x` and aggregate `y`. Keeps the `max` biggest groups (in first-seen order) and folds the rest into "Other". */
export function groupBy(t: Table, x: string, y: string, agg: Agg, max = 20): Bars {
  const xi = t.headers.indexOf(x), yi = t.headers.indexOf(y);
  const g = new Map<string, { sum: number; n: number }>();
  for (const r of t.rows) {
    if (xi < 0) break;
    const k = key(r[xi] === '' ? '(blank)' : r[xi]);
    let e = g.get(k);
    if (!e) g.set(k, (e = { sum: 0, n: 0 }));
    if (agg === 'count') { e.n++; continue; }
    const v = yi < 0 ? NaN : Number(r[yi]);
    if (r[yi] !== '' && Number.isFinite(v) && isNumeric(cellType(r[yi]))) { e.sum += v; e.n++; }
  }
  const val = (e: { sum: number; n: number }) => (agg === 'count' ? e.n : agg === 'sum' ? e.sum : e.n ? e.sum / e.n : 0);
  let entries = [...g].map(([k, e]) => [k.slice(1), val(e), e] as const);
  let others = 0;
  if (entries.length > max) {
    const keep = new Set(entries.slice().sort((a, b) => b[1] - a[1]).slice(0, max - 1).map((e) => e[0]));
    const rest = entries.filter((e) => !keep.has(e[0]));
    others = rest.length;
    const sum = rest.reduce((a, e) => a + e[2].sum, 0), n = rest.reduce((a, e) => a + e[2].n, 0);
    entries = [...entries.filter((e) => keep.has(e[0])), [`Other (${rest.length})`, val({ sum, n }), { sum, n }]];
  }
  return { labels: entries.map((e) => e[0]), values: entries.map((e) => clean(e[1])), others };
}

const clean = (n: number) => (Number.isFinite(n) ? Number(n.toPrecision(15)) : 0);

export function numbers(t: Table, col: string): number[] {
  const c = t.headers.indexOf(col);
  const out: number[] = [];
  if (c < 0) return out;
  for (const r of t.rows) if (isNumeric(cellType(r[c]))) out.push(Number(r[c]));
  return out;
}

/** Equal-width bins from min to max; `bins` defaults to Sturges' rule (clamped to 5–40). */
export function histogram(values: number[], bins = 0): { labels: string[]; values: number[]; edges: number[] } {
  if (!values.length) return { labels: [], values: [], edges: [] };
  let lo = Infinity, hi = -Infinity;
  for (const v of values) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const k = Math.max(1, Math.min(100, Math.floor(bins) || Math.max(5, Math.min(40, Math.ceil(Math.log2(values.length) + 1)))));
  if (lo === hi) return { labels: [fmtN(lo)], values: [values.length], edges: [lo, hi] };
  const w = (hi - lo) / k;
  const counts = new Array(k).fill(0);
  for (const v of values) counts[Math.min(k - 1, Math.floor((v - lo) / w))]++;
  const edges = Array.from({ length: k + 1 }, (_, i) => clean(lo + i * w));
  return { labels: counts.map((_, i) => `${fmtN(edges[i])}–${fmtN(edges[i + 1])}`), values: counts, edges };
}

const fmtN = (n: number) => String(Number(n.toPrecision(4)));

/** y values in x order (numeric/date x sorted, otherwise row order), thinned to at most `max` points. */
export function lineSeries(t: Table, x: string, y: string, max = 1000): { labels: string[]; values: number[] } {
  const xi = t.headers.indexOf(x), yi = t.headers.indexOf(y);
  if (yi < 0) return { labels: [], values: [] };
  let pts = t.rows.filter((r) => isNumeric(cellType(r[yi]))).map((r, i) => [xi < 0 ? String(i + 1) : r[xi], Number(r[yi])] as [string, number]);
  if (xi >= 0) {
    const xt = columnType(pts.map((p) => p[0]));
    if (isNumeric(xt)) pts = pts.sort((a, b) => Number(a[0]) - Number(b[0]));
    else if (xt === 'date' || xt === 'datetime') pts = pts.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  }
  if (pts.length > max) {
    const step = pts.length / max;
    pts = Array.from({ length: max }, (_, i) => pts[Math.floor(i * step)]);
  }
  return { labels: pts.map((p) => p[0]), values: pts.map((p) => p[1]) };
}

/** Rows where both x and y are numbers, thinned evenly to at most `max` points. */
export function scatter(t: Table, x: string, y: string, max = 2000): { x: number; y: number }[] {
  const xi = t.headers.indexOf(x), yi = t.headers.indexOf(y);
  if (xi < 0 || yi < 0) return [];
  let pts = t.rows.filter((r) => isNumeric(cellType(r[xi])) && isNumeric(cellType(r[yi]))).map((r) => ({ x: Number(r[xi]), y: Number(r[yi]) }));
  if (pts.length > max) {
    const step = pts.length / max;
    pts = Array.from({ length: max }, (_, i) => pts[Math.floor(i * step)]);
  }
  return pts;
}

/** Round axis ticks covering [lo, hi]. */
export function ticks(lo: number, hi: number, count = 5): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0];
  if (lo === hi) { lo = lo === 0 ? 0 : Math.min(0, lo); hi = hi === 0 ? 1 : Math.max(0, hi); }
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.5; v += step) out.push(clean(v));
  if (out[out.length - 1] < hi) out.push(clean(out[out.length - 1] + step));
  return out;
}
