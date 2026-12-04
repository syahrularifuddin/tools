// CSV core: RFC 4180 parsing with delimiter/quote detection, JSON records, column typing,
// profiling, cleaning/reshaping operations, validation and writers. Pure functions only.
// Shared by csv-to-sql (and its presets) and the chart in this folder.

export interface Issue { line: number; row?: number; col?: number; message: string }
export interface Parsed { rows: string[][]; lines: number[]; issues: Issue[] }
export interface Table { headers: string[]; rows: string[][] }

export const DELIMS = [',', ';', '\t', '|'] as const;
export const delimName = (d: string) => ({ ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' })[d] ?? `"${d}"`;

export const MAX_ROWS = 2_000_000;

/**
 * Parse delimited text (RFC 4180): quoted fields may hold delimiters, line breaks and doubled quotes.
 * CRLF, LF and CR all end a record; a leading BOM is skipped; fully blank lines are skipped.
 * Never throws: problems are reported as issues with 1-based line, row and column numbers.
 */
export function parseDelimited(text: string, delimiter = ',', quote = '"', onProgress?: (f: number) => void): Parsed {
  const n = text.length;
  const D = delimiter.charCodeAt(0), Q = quote.charCodeAt(0);
  const rows: string[][] = [], lines: number[] = [], issues: Issue[] = [];
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  let row: string[] = [];
  let line = 1, rowLine = 1, next = 1 << 20;
  const issue = (message: string) => { if (issues.length < 1000) issues.push({ line: rowLine, row: rows.length + 1, col: row.length + 1, message }); };
  const countNl = (a: number, b: number) => { let c = 0; for (let k = text.indexOf('\n', a); k !== -1 && k < b; k = text.indexOf('\n', k + 1)) c++; return c; };

  while (i < n) {
    let val: string;
    if (text.charCodeAt(i) === Q) {
      const open = line;
      let start = i + 1, j = start;
      val = '';
      for (;;) {
        const k = text.indexOf(quote, j);
        if (k === -1) {
          issue(`Quote opened on line ${open} is never closed`);
          val += text.slice(start);
          line += countNl(start, n);
          i = n;
          break;
        }
        if (text.charCodeAt(k + 1) === Q) { val += text.slice(start, k + 1); j = start = k + 2; continue; }
        val += text.slice(start, k);
        line += countNl(i, k);
        i = k + 1;
        break;
      }
      if (i < n) {
        const c = text.charCodeAt(i);
        if (c !== D && c !== 10 && c !== 13) {
          issue('Text after a closing quote');
          let j = i;
          while (j < n) { const d = text.charCodeAt(j); if (d === D || d === 10 || d === 13) break; j++; }
          val += text.slice(i, j);
          i = j;
        }
      }
    } else {
      let j = i;
      while (j < n) { const d = text.charCodeAt(j); if (d === D || d === 10 || d === 13) break; j++; }
      val = text.slice(i, j);
      if (val.includes(quote)) issue('Quote character inside an unquoted field');
      i = j;
    }
    row.push(val);
    if (i >= n) break;
    const c = text.charCodeAt(i);
    if (c === D) {
      i++;
      if (i >= n) row.push('');
      continue;
    }
    i += c === 13 && text.charCodeAt(i + 1) === 10 ? 2 : 1;
    if (row.length > 1 || row[0] !== '') { rows.push(row); lines.push(rowLine); }
    row = [];
    line++;
    rowLine = line;
    if (rows.length >= MAX_ROWS) { issues.push({ line, message: `Stopped after ${MAX_ROWS.toLocaleString('en')} rows` }); return { rows, lines, issues }; }
    if (onProgress && i > next) { onProgress(i / n); next = i + (1 << 20); }
  }
  if (row.length > 1 || (row.length === 1 && row[0] !== '')) { rows.push(row); lines.push(rowLine); }
  return { rows, lines, issues };
}

/** Guess the delimiter from the first ~64 KB: the candidate giving the most rows with the same field count (> 1). */
export function detectDelimiter(text: string, quote = '"'): string {
  const sample = text.slice(0, 65536);
  const cut = sample.length < text.length ? Math.max(sample.lastIndexOf('\n'), 1) : sample.length;
  let best = ',', bestScore = 0;
  for (const d of DELIMS) {
    const rows = parseDelimited(sample.slice(0, cut), d, quote).rows.slice(0, 50);
    const counts = new Map<number, number>();
    for (const r of rows) if (r.length > 1) counts.set(r.length, (counts.get(r.length) ?? 0) + 1);
    let score = 0;
    for (const [w, c] of counts) score = Math.max(score, c * 1000 + Math.min(w, 999));
    if (score > bestScore) { best = d; bestScore = score; }
  }
  return best;
}

/** `'` when fields are wrapped in single quotes and double quotes never appear; otherwise `"`. */
export function detectQuote(text: string): string {
  const s = text.slice(0, 65536);
  if (s.includes('"')) return '"';
  return /(^|[,;\t|])'[^'\n]*'(?=[,;\t|]|\r?\n|$)/m.test(s) ? "'" : '"';
}

/** Unique, non-blank header names: blanks become column_N, repeats get _2, _3… */
export function uniqueHeaders(names: string[]): string[] {
  const seen = new Set<string>();
  return names.map((raw, i) => {
    const base = raw.trim() || `column_${i + 1}`;
    let name = base, k = 2;
    while (seen.has(name)) name = `${base}_${k++}`;
    seen.add(name);
    return name;
  });
}

/** Rows to a rectangular table. Short rows are padded with "", long rows get extra column_N headers. */
export function toTable(p: { rows: string[][] }, header: boolean): Table {
  const src = header ? p.rows.slice(1) : p.rows;
  let width = header && p.rows[0] ? p.rows[0].length : 0;
  for (const r of src) if (r.length > width) width = r.length;
  const head = header && p.rows[0] ? p.rows[0] : [];
  const headers = uniqueHeaders(Array.from({ length: width }, (_, i) => head[i] ?? ''));
  const rows = src.map((r) => (r.length === width ? r : r.concat(Array(width - r.length).fill(''))));
  return { headers, rows };
}

// ---------- JSON ----------

export class InputError extends Error {}

/** "Unexpected token … at position 41" → line/column, for a precise JSON error. */
export function jsonError(text: string, e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const lc = /line (\d+) column (\d+)/.exec(msg);
  if (lc) return `Invalid JSON at line ${lc[1]}, column ${lc[2]}`;
  const pos = /position (\d+)/.exec(msg);
  if (pos) {
    const before = text.slice(0, Number(pos[1])).split('\n');
    return `Invalid JSON at line ${before.length}, column ${before[before.length - 1].length + 1}`;
  }
  return 'Invalid JSON: the text ends too early or is not JSON';
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The records in a JSON document: the top array, or the first array of objects found inside an object, or the object itself. */
export function findRecords(data: unknown): { records: unknown[]; path: string } {
  if (Array.isArray(data)) return { records: data, path: '' };
  if (isRecord(data)) {
    const queue: [Record<string, unknown>, string][] = [[data, '']];
    for (let q = 0; q < queue.length && q < 200; q++) {
      const [obj, at] = queue[q];
      for (const [k, v] of Object.entries(obj)) {
        const p = at ? `${at}.${k}` : k;
        if (Array.isArray(v) && v.length && v.every(isRecord)) return { records: v, path: p };
        if (isRecord(v)) queue.push([v, p]);
      }
    }
    return { records: [data], path: '' };
  }
  return { records: [data], path: '' };
}

const cellOf = (v: unknown): string =>
  v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);

/** Flatten nested objects into dot keys; arrays stay as JSON text. */
function flatten(obj: Record<string, unknown>, prefix: string, out: Map<string, string>) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isRecord(v) && Object.keys(v).length) flatten(v, key, out);
    else out.set(key, cellOf(v));
  }
}

export function jsonToTable(text: string): Table & { path: string } {
  let data: unknown;
  try { data = JSON.parse(text.replace(/^﻿/, '')); } catch (e) { throw new InputError(jsonError(text, e)); }
  const { records, path } = findRecords(data);
  const cols = new Map<string, number>();
  const flat = records.map((r) => {
    const m = new Map<string, string>();
    if (isRecord(r)) flatten(r, '', m); else m.set('value', cellOf(r));
    for (const k of m.keys()) if (!cols.has(k)) cols.set(k, cols.size);
    return m;
  });
  const headers = [...cols.keys()];
  return { headers, rows: flat.map((m) => headers.map((h) => m.get(h) ?? '')), path };
}

// ---------- Types ----------

export type CellType = 'empty' | 'integer' | 'number' | 'boolean' | 'date' | 'datetime' | 'text';
// Leading zeros (zip codes, IDs like 007) stay text so they are never mangled.
const INT = /^-?(0|[1-9]\d*)$/;
const NUM = /^-?(0|[1-9]\d*)?(\.\d+)?([eE][+-]?\d+)?$/;
const BOOL = /^(true|false|yes|no)$/i;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DATETIME = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[T ]([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;

export function cellType(v: string): CellType {
  if (v === '') return 'empty';
  if (INT.test(v)) return 'integer';
  if (NUM.test(v) && /\d/.test(v) && v !== '-') return 'number';
  if (BOOL.test(v)) return 'boolean';
  if (DATE.test(v)) return 'date';
  if (DATETIME.test(v)) return 'datetime';
  return 'text';
}

export const isNumeric = (t: CellType) => t === 'integer' || t === 'number';

/** One type for a column: integers widen to number, dates to datetime; anything else mixed is text. */
export function columnType(values: Iterable<string>): CellType {
  let t: CellType = 'empty';
  for (const v of values) {
    const c = cellType(v);
    if (c === 'empty' || c === t) continue;
    if (t === 'empty') t = c;
    else if (isNumeric(t) && isNumeric(c)) t = 'number';
    else if ((t === 'date' || t === 'datetime') && (c === 'date' || c === 'datetime')) t = 'datetime';
    else return 'text';
  }
  return t;
}

export function columnTypes(t: Table, sample = Infinity): CellType[] {
  const rows = sample < t.rows.length ? t.rows.slice(0, sample) : t.rows;
  return t.headers.map((_, c) => columnType(rows.map((r) => r[c])));
}

// ---------- Profile ----------

export interface ColumnProfile {
  name: string; type: CellType; filled: number; missing: number; unique: number; uniqueCapped: boolean;
  min?: string; max?: string; mean?: number; sum?: number; minLen: number; maxLen: number;
  top: { value: string; count: number }[];
}

const UNIQUE_CAP = 100_000;

export function profile(t: Table): ColumnProfile[] {
  const types = columnTypes(t);
  return t.headers.map((name, c) => {
    const type = types[c];
    const counts = new Map<string, number>();
    let filled = 0, minLen = Infinity, maxLen = 0, capped = false;
    let lo = Infinity, hi = -Infinity, s = 0, comp = 0, minS = '', maxS = '';
    for (const r of t.rows) {
      const v = r[c];
      if (v === '') continue;
      filled++;
      if (v.length < minLen) minLen = v.length;
      if (v.length > maxLen) maxLen = v.length;
      const k = key(v);
      if (counts.size < UNIQUE_CAP || counts.has(k)) counts.set(k, (counts.get(k) ?? 0) + 1); else capped = true;
      if (isNumeric(type)) {
        const x = Number(v);
        if (x < lo) lo = x;
        if (x > hi) hi = x;
        const y = s + x; // Neumaier compensated sum
        comp += Math.abs(s) >= Math.abs(x) ? s - y + x : x - y + s;
        s = y;
      } else if (type === 'date' || type === 'datetime') {
        if (!minS || v < minS) minS = v;
        if (!maxS || v > maxS) maxS = v;
      }
    }
    // Top 3 in one pass (sorting 100k distinct values per column is slow).
    const best: { value: string; count: number }[] = [];
    for (const [value, count] of counts) {
      if (count < 2 || (best.length === 3 && count <= best[2].count)) continue;
      best.push({ value: value.slice(1), count });
      best.sort((a, b) => b.count - a.count);
      if (best.length > 3) best.pop();
    }
    const p: ColumnProfile = { name, type, filled, missing: t.rows.length - filled, unique: counts.size, uniqueCapped: capped, minLen: filled ? minLen : 0, maxLen, top: best };
    if (isNumeric(type) && filled) Object.assign(p, { min: String(lo), max: String(hi), sum: s + comp, mean: (s + comp) / filled });
    if ((type === 'date' || type === 'datetime') && filled) Object.assign(p, { min: minS, max: maxS });
    return p;
  });
}

// ---------- Operations ----------

export interface ShapeOps {
  trim: boolean;
  /** Split one column into several. */
  split?: { col: string; sep: string; keep: boolean } | null;
  /** Join columns into a new one. */
  merge?: { cols: string[]; sep: string; name: string; keep: boolean } | null;
}

export interface FinishOps {
  fill?: string | null;
  dropEmptyRows: boolean;
  dropIncomplete: boolean;
  dropEmptyCols: boolean;
  /** null = keep duplicates; [] = whole row; else key columns. */
  dedupe?: string[] | null;
  filter?: { col: string; op: FilterOp; value: string } | null;
  sort?: { col: string; dir: 'asc' | 'desc' } | null;
}

export type FilterOp = 'contains' | 'not-contains' | 'equals' | 'not-equals' | 'starts' | 'gt' | 'lt' | 'empty' | 'not-empty';
export const FILTER_OPS: { value: FilterOp; label: string }[] = [
  { value: 'contains', label: 'contains' }, { value: 'not-contains', label: 'does not contain' },
  { value: 'equals', label: 'equals' }, { value: 'not-equals', label: 'does not equal' },
  { value: 'starts', label: 'starts with' }, { value: 'gt', label: 'greater than' }, { value: 'lt', label: 'less than' },
  { value: 'empty', label: 'is empty' }, { value: 'not-empty', label: 'is not empty' },
];

/** Split cells on `sep` into col_1…col_N (N = most parts in any row). */
export function splitColumn(t: Table, col: string, sep: string, keep: boolean): Table {
  const c = t.headers.indexOf(col);
  if (c < 0 || !sep) return t;
  const parts = t.rows.map((r) => r[c].split(sep).map((x) => x.trim()));
  const n = Math.max(1, ...parts.map((p) => p.length));
  const names = Array.from({ length: n }, (_, i) => `${col}_${i + 1}`);
  const headers = uniqueHeaders([...t.headers.slice(0, keep ? c + 1 : c), ...names, ...t.headers.slice(c + 1)]);
  const rows = t.rows.map((r, i) => [...r.slice(0, keep ? c + 1 : c), ...names.map((_, k) => parts[i][k] ?? ''), ...r.slice(c + 1)]);
  return { headers, rows };
}

/** Join columns with `sep`, skipping blanks, into `name` (placed where the first merged column was). */
export function mergeColumns(t: Table, cols: string[], sep: string, name: string, keep: boolean): Table {
  const idx = cols.map((c) => t.headers.indexOf(c)).filter((i) => i >= 0);
  if (idx.length < 2) return t;
  const at = Math.min(...idx);
  const drop = new Set(keep ? [] : idx);
  const merged = (r: string[]) => idx.map((i) => r[i]).filter((v) => v !== '').join(sep);
  const pick = <T>(arr: T[], extra: T) => {
    const out: T[] = [];
    arr.forEach((v, i) => { if (i === at) out.push(extra); if (!drop.has(i)) out.push(v); });
    return out;
  };
  return { headers: uniqueHeaders(pick(t.headers, name || 'merged')), rows: t.rows.map((r) => pick(r, merged(r))) };
}

export function shape(t: Table, ops: ShapeOps): Table {
  let out = ops.trim ? { headers: t.headers, rows: t.rows.map((r) => r.map((v) => v.trim())) } : t;
  if (ops.split) out = splitColumn(out, ops.split.col, ops.split.sep, ops.split.keep);
  if (ops.merge) out = mergeColumns(out, ops.merge.cols, ops.merge.sep, ops.merge.name, ops.merge.keep);
  return out;
}

/**
 * Map/Set key for cell text. Prefixing makes a fresh string: Chrome hashes the cells that came
 * from the parser/worker very slowly the first time (4 s vs 0.3 s on a 20 MB file).
 */
export const key = (v: string) => '\u0001' + v;
const keyOf = (r: string[], idx: number[] | null) => key((idx ? idx.map((i) => r[i]) : r).join('\u0001'));

/** Groups of rows that repeat (by all columns or by key columns). Row numbers are 1-based. */
export function duplicateGroups(t: Table, keyCols: string[] = []): { rows: number[]; sample: string[] }[] {
  const idx = keyCols.length ? keyCols.map((c) => t.headers.indexOf(c)).filter((i) => i >= 0) : null;
  const seen = new Map<string, number[]>();
  t.rows.forEach((r, i) => {
    const k = keyOf(r, idx);
    const g = seen.get(k);
    if (g) g.push(i + 1); else seen.set(k, [i + 1]);
  });
  return [...seen.values()].filter((g) => g.length > 1).map((g) => ({ rows: g, sample: t.rows[g[0] - 1] }));
}

/** Blank cells per column and rows with at least one blank. */
export function missingStats(t: Table): { perColumn: number[]; rowsWithBlanks: number; cells: number } {
  const perColumn = t.headers.map(() => 0);
  let rowsWithBlanks = 0, cells = 0;
  for (const r of t.rows) {
    let any = false;
    r.forEach((v, c) => { if (v.trim() === '') { perColumn[c]++; cells++; any = true; } });
    if (any) rowsWithBlanks++;
  }
  return { perColumn, rowsWithBlanks, cells };
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Numbers sort numerically (blanks last), everything else by natural text order. Stable. */
export function sortRows(t: Table, col: string, dir: 'asc' | 'desc'): Table {
  const c = t.headers.indexOf(col);
  if (c < 0) return t;
  const numeric = isNumeric(columnType(t.rows.map((r) => r[c])));
  const sign = dir === 'desc' ? -1 : 1;
  const rows = t.rows.slice().sort((a, b) => {
    const x = a[c], y = b[c];
    if (x === '' || y === '') return x === y ? 0 : x === '' ? 1 : -1;
    return sign * (numeric ? Number(x) - Number(y) : collator.compare(x, y));
  });
  return { headers: t.headers, rows };
}

export function filterRows(t: Table, col: string, op: FilterOp, value: string): Table {
  const c = t.headers.indexOf(col);
  if (c < 0) return t;
  const v = value.toLowerCase();
  const num = Number(value);
  const test: (x: string) => boolean = {
    contains: (x: string) => x.toLowerCase().includes(v),
    'not-contains': (x: string) => !x.toLowerCase().includes(v),
    equals: (x: string) => x.toLowerCase() === v,
    'not-equals': (x: string) => x.toLowerCase() !== v,
    starts: (x: string) => x.toLowerCase().startsWith(v),
    gt: (x: string) => x !== '' && (Number.isFinite(num) && cellType(x) !== 'text' && Number.isFinite(Number(x)) ? Number(x) > num : collator.compare(x, value) > 0),
    lt: (x: string) => x !== '' && (Number.isFinite(num) && cellType(x) !== 'text' && Number.isFinite(Number(x)) ? Number(x) < num : collator.compare(x, value) < 0),
    empty: (x: string) => x.trim() === '',
    'not-empty': (x: string) => x.trim() !== '',
  }[op];
  if ((op !== 'empty' && op !== 'not-empty') && value === '') return t;
  return { headers: t.headers, rows: t.rows.filter((r) => test(r[c])) };
}

export interface FinishResult { table: Table; emptyRows: number; incomplete: number; duplicates: number; filtered: number; droppedCols: string[] }

export function finish(t: Table, ops: FinishOps): FinishResult {
  let rows = t.rows, headers = t.headers;
  const res = { emptyRows: 0, incomplete: 0, duplicates: 0, filtered: 0, droppedCols: [] as string[] };
  if (ops.dropEmptyRows) {
    const before = rows.length;
    rows = rows.filter((r) => r.some((v) => v.trim() !== ''));
    res.emptyRows = before - rows.length;
  }
  if (ops.dropIncomplete) {
    const before = rows.length;
    rows = rows.filter((r) => r.every((v) => v.trim() !== ''));
    res.incomplete = before - rows.length;
  }
  if (ops.fill != null && ops.fill !== '') {
    const f = ops.fill;
    rows = rows.map((r) => (r.some((v) => v.trim() === '') ? r.map((v) => (v.trim() === '' ? f : v)) : r));
  }
  if (ops.dropEmptyCols) {
    const keep = headers.map((_, c) => rows.some((r) => r[c].trim() !== ''));
    if (keep.includes(false)) {
      res.droppedCols = headers.filter((_, c) => !keep[c]);
      headers = headers.filter((_, c) => keep[c]);
      rows = rows.map((r) => r.filter((_, c) => keep[c]));
    }
  }
  if (ops.dedupe) {
    const idx = ops.dedupe.length ? ops.dedupe.map((c) => headers.indexOf(c)).filter((i) => i >= 0) : null;
    const seen = new Set<string>();
    const before = rows.length;
    rows = rows.filter((r) => { const k = keyOf(r, idx); if (seen.has(k)) return false; seen.add(k); return true; });
    res.duplicates = before - rows.length;
  }
  let out: Table = { headers, rows };
  if (ops.filter) {
    const before = out.rows.length;
    out = filterRows(out, ops.filter.col, ops.filter.op, ops.filter.value);
    res.filtered = before - out.rows.length;
  }
  if (ops.sort) out = sortRows(out, ops.sort.col, ops.sort.dir);
  return { table: out, ...res };
}

// ---------- Validation ----------

/** Structural and content problems, each with a source line (and column where it applies). */
export function validateCsv(p: Parsed, header: boolean, limit = 500): Issue[] {
  const out: Issue[] = p.issues.slice(0, limit);
  if (!p.rows.length) return out;
  const width = p.rows[0].length;
  if (header) {
    const seen = new Map<string, number>();
    p.rows[0].forEach((h, c) => {
      const name = h.trim();
      if (!name) out.push({ line: p.lines[0], row: 1, col: c + 1, message: 'Header is blank' });
      else if (seen.has(name)) out.push({ line: p.lines[0], row: 1, col: c + 1, message: `Header "${name}" repeats column ${seen.get(name)}` });
      else seen.set(name, c + 1);
    });
  }
  for (let i = 1; i < p.rows.length && out.length < limit; i++) {
    const n = p.rows[i].length;
    if (n !== width) out.push({ line: p.lines[i], row: i + 1, message: `Expected ${width} field${width === 1 ? '' : 's'}, found ${n}` });
  }
  // Mostly-numeric columns with a few non-numbers: likely typos.
  const data = header ? p.rows.slice(1) : p.rows;
  const off = header ? 1 : 0;
  for (let c = 0; c < width && out.length < limit; c++) {
    let num = 0, other = 0;
    for (const r of data) { const t = cellType(r[c] ?? ''); if (isNumeric(t)) num++; else if (t !== 'empty') other++; }
    if (num >= 3 && other > 0 && other <= num / 4) {
      const name = header ? `"${p.rows[0][c]}"` : `column ${c + 1}`;
      data.forEach((r, i) => {
        const v = r[c] ?? '';
        const t = cellType(v);
        if (out.length < limit && t !== 'empty' && !isNumeric(t)) out.push({ line: p.lines[i + off], row: i + off + 1, col: c + 1, message: `${name} holds numbers, but this cell is "${v.length > 40 ? `${v.slice(0, 40)}…` : v}"` });
      });
    }
  }
  return out.sort((a, b) => a.line - b.line || (a.col ?? 0) - (b.col ?? 0));
}

// ---------- Writers ----------

export interface DelimOpts { delimiter: string; quoteAll?: boolean; eol?: '\n' | '\r\n'; header?: boolean }

export function writeDelimited(t: Table, o: DelimOpts): string {
  const eol = o.eol ?? '\n';
  const needs = new RegExp(`["\\r\\n${o.delimiter.replace(/[\\^\]-]/g, '\\$&')}]|^\\s|\\s$`);
  const cell = (v: string) => (o.quoteAll || needs.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = o.header === false ? [] : [t.headers.map(cell).join(o.delimiter)];
  for (const r of t.rows) lines.push(r.map(cell).join(o.delimiter));
  return lines.join(eol) + (lines.length ? eol : '');
}

export function typedValue(v: string, t: CellType): string | number | boolean | null {
  if (v === '') return null;
  if (isNumeric(t)) return Number(v);
  if (t === 'boolean') return /^(true|yes)$/i.test(v);
  return v;
}

export interface JsonOpts { shape: 'objects' | 'arrays'; types: boolean; indent: number }

/** `colTypes`: types worked out on the full table when `t` is only a preview slice. */
export function writeJson(t: Table, o: JsonOpts, colTypes?: CellType[]): string {
  const types = o.types ? (colTypes ?? columnTypes(t)) : null;
  const val = (v: string, c: number) => (types ? typedValue(v, types[c]) : v);
  const data = o.shape === 'arrays'
    ? [t.headers, ...t.rows.map((r) => r.map(val))]
    : t.rows.map((r) => Object.fromEntries(t.headers.map((h, c) => [h, val(r[c], c)])));
  return JSON.stringify(data, null, o.indent || undefined);
}

// ---------- Input ----------

export type Source = 'auto' | 'csv' | 'json';
export interface Loaded { table: Table; parsed: Parsed | null; delimiter: string; quote: string; kind: 'csv' | 'json'; path: string }

/** Turn input text into a table: JSON (when asked, or auto and it looks like JSON) or delimited text. */
export function load(text: string, o: { source: Source; delimiter: string; quote: string; header: boolean }, onProgress?: (f: number) => void): Loaded {
  const trimmed = text.trimStart().replace(/^﻿/, '');
  if (o.source === 'json' || (o.source === 'auto' && /^[[{]/.test(trimmed))) {
    try {
      const t = jsonToTable(trimmed);
      return { table: { headers: t.headers, rows: t.rows }, parsed: null, delimiter: ',', quote: '"', kind: 'json', path: t.path };
    } catch (e) {
      if (o.source === 'json') throw e;
    }
  }
  const quote = o.quote === 'auto' ? detectQuote(text) : o.quote;
  const delimiter = o.delimiter === 'auto' ? detectDelimiter(text, quote) : o.delimiter;
  const parsed = parseDelimited(text, delimiter, quote, onProgress);
  return { table: toTable(parsed, o.header), parsed, delimiter, quote, kind: 'csv', path: '' };
}

export const MAX_FILE = 200 * 1024 * 1024;
