// JSON core shared by the B4 tools: a strict parser with line:column errors, key order kept
// (objects are Maps), and numbers that a double can't hold kept as their original text.

/** A number whose digits a JavaScript double would change (e.g. 12345678901234567890). */
export class BigNum {
  constructor(public raw: string) {}
  toString() { return this.raw; }
}
export type JObj = Map<string, Json>;
export type Json = null | boolean | number | string | BigNum | bigint | Json[] | JObj;

export interface ParseError { message: string; line: number; col: number; offset: number }
export type ParseResult = { ok: true; value: Json; warnings: string[] } | { ok: false; error: ParseError };

export const MAX_DEPTH = 2000;

class Fail extends Error {
  constructor(message: string, public at: number) { super(message); }
}

/** 1-based line and column (in UTF-16 units) of an offset. */
export function lineCol(text: string, offset: number): { line: number; col: number } {
  let line = 1, start = 0;
  for (let i = text.indexOf('\n'); i !== -1 && i < offset; i = text.indexOf('\n', i + 1)) { line++; start = i + 1; }
  return { line, col: offset - start + 1 };
}

/** The offending line with a caret under the column, for error messages. */
export function codeFrame(text: string, line: number, col: number): string {
  const src = text.split('\n')[line - 1] ?? '';
  const from = Math.max(0, col - 60);
  const shown = src.slice(from, from + 100).replace(/\t/g, ' ');
  return `${shown}\n${' '.repeat(Math.max(0, col - 1 - from))}^`;
}

function describe(ch: string | undefined): string {
  if (ch === undefined || ch === '') return 'end of input';
  const cp = ch.codePointAt(0)!;
  if (cp < 0x20 || (cp >= 0x7f && cp <= 0xa0) || cp === 0xfeff || (cp >= 0x2000 && cp <= 0x200f) || cp === 0x2028 || cp === 0x2029)
    return `invisible character U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
  return `'${String.fromCodePoint(cp)}'`;
}

const digitsOf = (s: string) => s.replace(/^-/, '').replace(/[eE].*$/, '').replace('.', '').replace(/^0+/, '').replace(/0+$/, '');

/** Number from JSON text, or BigNum when a double would not keep the digits. */
export function toNumber(raw: string): number | BigNum {
  const n = Number(raw);
  if (!Number.isFinite(n)) return new BigNum(raw);
  if (raw.length > 15 && digitsOf(raw) !== digitsOf(String(Math.abs(n)).replace(/e.*$/, ''))) return new BigNum(raw);
  return n;
}

const NUM = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

/** Strict JSON (RFC 8259). Duplicate keys are allowed (last wins) and reported as warnings. */
export function parseJson(text: string): ParseResult {
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const warnings: string[] = [];
  const fail = (message: string, at = i): never => { throw new Fail(message, at); };

  const ws = () => {
    for (;;) {
      const c = text.charCodeAt(i);
      if (c === 32 || c === 10 || c === 13 || c === 9) i++;
      else if (c === 47 && (text[i + 1] === '/' || text[i + 1] === '*')) fail('Comments are not allowed in JSON');
      else return;
    }
  };

  const string = (): string => {
    const start = ++i;
    let out = '';
    let chunk = start;
    for (;;) {
      const c = text.charCodeAt(i);
      if (c === 34) { out += text.slice(chunk, i); i++; return out; }
      if (Number.isNaN(c)) fail('Unterminated string: missing closing "', start - 1);
      if (c < 0x20) fail(c === 10 ? 'Line break inside a string: write it as \\n' : `Control character U+${c.toString(16).toUpperCase().padStart(4, '0')} inside a string must be escaped`);
      if (c === 92) {
        out += text.slice(chunk, i);
        const e = text[i + 1];
        const simple: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (e !== undefined && e in simple) { out += simple[e]; i += 2; }
        else if (e === 'u') {
          const hex = text.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Bad Unicode escape: \\u needs 4 hex digits');
          out += String.fromCharCode(parseInt(hex, 16));
          i += 6;
        } else fail(`Bad escape \\${e ?? ''} inside a string`);
        chunk = i;
      } else i++;
    }
  };

  const number = (): number | BigNum => {
    const start = i;
    if (text[i] === '+') fail("Numbers can't start with '+'");
    if (text[i] === '.') fail('Numbers need a digit before the decimal point');
    NUM.lastIndex = i;
    const m = NUM.exec(text);
    if (!m) fail(text[i] === '-' && text.startsWith('Infinity', i + 1) ? '-Infinity is not valid JSON' : 'Invalid number');
    const raw = m![0];
    i += raw.length;
    const next = text[i];
    if (next !== undefined && /[0-9]/.test(next) && /^-?0$/.test(raw)) fail('Leading zeros are not allowed in numbers', start);
    if (next === '.') fail('Expected digits after the decimal point', i + 1);
    if (next === 'e' || next === 'E') fail('Expected digits in the exponent', i + 1);
    return toNumber(raw);
  };

  const value = (depth: number): Json => {
    if (depth > MAX_DEPTH) fail(`Nesting deeper than ${MAX_DEPTH} levels`);
    const c = text[i];
    if (c === '{') {
      i++;
      const obj: JObj = new Map();
      ws();
      if (text[i] === '}') { i++; return obj; }
      for (;;) {
        if (text[i] !== '"') {
          const k = text[i];
          if (k === '}') fail('Trailing comma before } is not allowed');
          if (k === "'") fail('Property names need double quotes, not single quotes');
          if (k !== undefined && /[A-Za-z_$]/.test(k)) fail('Property names must be in double quotes');
          fail(`Expected a property name in double quotes, found ${describe(k)}`);
        }
        const at = i;
        const key = string();
        ws();
        if (text[i] !== ':') fail(`Expected ':' after property name "${key}", found ${describe(text[i])}`);
        i++;
        ws();
        const v = value(depth + 1);
        if (obj.has(key) && warnings.length < 50) { const p = lineCol(text, at); warnings.push(`Duplicate key "${key}" at line ${p.line}, column ${p.col}; the last value wins.`); }
        obj.set(key, v);
        ws();
        if (text[i] === ',') { i++; ws(); continue; }
        if (text[i] === '}') { i++; return obj; }
        fail(text[i] === '"' ? "Expected ',' between properties" : `Expected ',' or '}' after a property value, found ${describe(text[i])}`);
      }
    }
    if (c === '[') {
      i++;
      const arr: Json[] = [];
      ws();
      if (text[i] === ']') { i++; return arr; }
      for (;;) {
        if (text[i] === ']') fail('Trailing comma before ] is not allowed');
        if (text[i] === ',') fail('Empty array element (two commas in a row)');
        arr.push(value(depth + 1));
        ws();
        if (text[i] === ',') { i++; ws(); continue; }
        if (text[i] === ']') { i++; return arr; }
        fail(`Expected ',' or ']' after an array element, found ${describe(text[i])}`);
      }
    }
    if (c === '"') return string();
    if (c === '-' || c === '+' || c === '.' || (c !== undefined && c >= '0' && c <= '9')) return number();
    for (const [word, v] of [['true', true], ['false', false], ['null', null]] as const) if (text.startsWith(word, i)) { i += word.length; return v; }
    if (c === "'") fail('Strings need double quotes, not single quotes');
    const word = /^[A-Za-z_$][\w$]*/.exec(text.slice(i, i + 40))?.[0];
    if (word === 'NaN' || word === 'Infinity' || word === 'undefined') fail(`${word} is not valid JSON; use null or a string`);
    if (word === 'True' || word === 'False' || word === 'None' || word === 'Null') fail(`${word} is not valid JSON; use ${word === 'None' || word === 'Null' ? 'null' : word.toLowerCase()}`);
    if (word) fail(`Unexpected word '${word}'; strings need double quotes`);
    return fail(c === undefined ? 'Unexpected end of input' : `Unexpected ${describe(c)}`);
  };

  try {
    ws();
    if (i >= text.length) fail('The input is empty');
    const v = value(0);
    ws();
    if (i < text.length) fail(`Unexpected ${describe(text[i])} after the end of the JSON value`);
    return { ok: true, value: v, warnings };
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    const at = Math.min(e.at, text.length);
    return { ok: false, error: { message: e.message, offset: at, ...lineCol(text, at) } };
  }
}

export const isObj = (v: unknown): v is JObj => v instanceof Map;

/** JSON text. indent '' = minified. */
export function stringify(v: Json, indent: string | number = 2, sortKeys = false): string {
  const pad = typeof indent === 'number' ? ' '.repeat(indent) : indent;
  const out: string[] = [];
  const walk = (x: Json, ind: string) => {
    if (x === null || typeof x === 'boolean') out.push(String(x));
    else if (typeof x === 'number') out.push(Number.isFinite(x) ? String(x) : 'null');
    else if (typeof x === 'string') out.push(JSON.stringify(x));
    else if (typeof x === 'bigint' || x instanceof BigNum) out.push(String(x));
    else if (Array.isArray(x)) {
      if (!x.length) { out.push('[]'); return; }
      const inner = ind + pad;
      out.push(pad ? '[\n' + inner : '[');
      x.forEach((y, k) => { if (k) out.push(pad ? ',\n' + inner : ','); walk(y, inner); });
      out.push(pad ? '\n' + ind + ']' : ']');
    } else {
      if (!x.size) { out.push('{}'); return; }
      const inner = ind + pad;
      const keys = [...x.keys()];
      if (sortKeys) keys.sort(compareKeys);
      out.push(pad ? '{\n' + inner : '{');
      keys.forEach((k, n) => {
        if (n) out.push(pad ? ',\n' + inner : ',');
        out.push(JSON.stringify(k), pad ? ': ' : ':');
        walk(x.get(k)!, inner);
      });
      out.push(pad ? '\n' + ind + '}' : '}');
    }
  };
  walk(v, '');
  return out.join('');
}

/** Code-point order, like most "sort keys" implementations; stable and locale-independent. */
export const compareKeys = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Same value with object keys sorted (recursively). */
export function sortKeysDeep(v: Json): Json {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (isObj(v)) return new Map([...v.keys()].sort(compareKeys).map((k) => [k, sortKeysDeep(v.get(k)!)]));
  return v;
}

export type Kind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
export function kindOf(v: Json): Kind {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (isObj(v)) return 'object';
  if (typeof v === 'number' || typeof v === 'bigint' || v instanceof BigNum) return 'number';
  return typeof v as 'string' | 'boolean';
}

export interface Stats { objects: number; arrays: number; strings: number; numbers: number; booleans: number; nulls: number; keys: number; depth: number; bigNumbers: number }
export function stats(v: Json): Stats {
  const s: Stats = { objects: 0, arrays: 0, strings: 0, numbers: 0, booleans: 0, nulls: 0, keys: 0, depth: 0, bigNumbers: 0 };
  const walk = (x: Json, d: number) => {
    s.depth = Math.max(s.depth, d);
    const k = kindOf(x);
    if (k === 'object') { s.objects++; s.keys += (x as JObj).size; for (const y of (x as JObj).values()) walk(y, d + 1); }
    else if (k === 'array') { s.arrays++; for (const y of x as Json[]) walk(y, d + 1); }
    else if (k === 'number') { s.numbers++; if (x instanceof BigNum) s.bigNumbers++; }
    else s[k === 'string' ? 'strings' : k === 'boolean' ? 'booleans' : 'nulls']++;
  };
  walk(v, 0);
  return s;
}

// ---- paths (shared with json-flatten, json-diff, json-path) ----

const IDENT = /^[A-Za-z_$][\w$]*$/;
/** Append a key or index to a path: a.b, a["x y"], a[0] (or a.0 with dotIndex). */
export function pathJoin(base: string, seg: string | number, dotIndex = false): string {
  if (typeof seg === 'number') return dotIndex ? (base ? `${base}.${seg}` : String(seg)) : `${base}[${seg}]`;
  if (IDENT.test(seg)) return base ? `${base}.${seg}` : seg;
  return `${base}[${JSON.stringify(seg)}]`;
}

// ---- CSV ----

/** Rows for CSV: one per array item (or the single object); nested values flattened to dot paths. */
export function toTable(v: Json, flat: (v: Json) => Map<string, Json>): { columns: string[]; rows: string[][] } | { error: string } {
  const items = Array.isArray(v) ? v : [v];
  if (!items.length) return { error: 'The array is empty, so there are no rows.' };
  const cols = new Map<string, number>();
  const maps = items.map((it) => {
    const m = isObj(it) || Array.isArray(it) ? flat(it) : new Map<string, Json>([['value', it]]);
    for (const k of m.keys()) if (!cols.has(k)) cols.set(k, cols.size);
    return m;
  });
  const columns = [...cols.keys()];
  const cell = (x: Json | undefined) => (x === undefined || x === null ? '' : typeof x === 'string' ? x : stringify(x, ''));
  return { columns, rows: maps.map((m) => columns.map((c) => cell(m.get(c)))) };
}

// ---- errors for the UI ----

export interface Problem { message: string; line?: number; col?: number; frame?: string }

/** A parse error with the source line and a caret, ready for CodeOutput. */
export function problemAt(text: string, message: string, line?: number, col?: number): Problem {
  return line ? { message, line, col: col ?? 1, frame: codeFrame(text, line, col ?? 1) } : { message };
}

/** Value for the `yaml` library: Maps stay Maps (key order), big integers become BigInt. */
export function forYaml(v: Json): unknown {
  if (Array.isArray(v)) return v.map(forYaml);
  if (isObj(v)) return new Map([...v].map(([k, x]) => [k, forYaml(x)]));
  if (v instanceof BigNum) return /^-?\d+$/.test(v.raw) ? BigInt(v.raw) : Number(v.raw);
  return v;
}
