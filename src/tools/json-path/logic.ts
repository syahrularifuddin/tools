// A JSONPath subset (close to RFC 9535) with its own parser and evaluator. Filters are parsed into
// a small expression tree and evaluated here; nothing is ever run as code.
import { isObj, kindOf, pathJoin, stringify, sortKeysDeep, toNumber, type Json } from '../json-studio/logic';

type Sel =
  | { t: 'name'; name: string }
  | { t: 'wild' }
  | { t: 'index'; i: number }
  | { t: 'slice'; start?: number; end?: number; step?: number }
  | { t: 'filter'; e: Expr };
interface Seg { desc: boolean; sels: Sel[] }
interface Query { root: '$' | '@'; segs: Seg[] }
type Operand = { t: 'lit'; v: Json } | { t: 'query'; q: Query };
type Expr =
  | { t: 'or' | 'and'; a: Expr; b: Expr }
  | { t: 'not'; e: Expr }
  | { t: 'cmp'; op: string; a: Operand; b: Operand }
  | { t: 'exists'; q: Query };

export interface Node { path: string; value: Json }

class QueryError extends Error {
  constructor(message: string, public at: number) { super(message); }
}

const NAME = /[A-Za-z_$\u0080-￿][\w$\u0080-￿-]*/y;
const INT = /-?\d+/y;
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const OPS = ['==', '!=', '<=', '>=', '<', '>'];
const MAX_NESTING = 64;

export function parsePath(src: string): Query {
  let i = 0;
  let nest = 0;
  const fail = (m: string, at = i): never => { throw new QueryError(m, at); };
  const ws = () => { while (/\s/.test(src[i] ?? '')) i++; };
  const sticky = (re: RegExp) => { re.lastIndex = i; const m = re.exec(src); if (m) i += m[0].length; return m?.[0]; };
  const expect = (s: string, what = `'${s}'`) => { ws(); if (!src.startsWith(s, i)) fail(`Expected ${what}${i >= src.length ? ' but the query ended' : ` at "${src.slice(i, i + 8)}"`}`); i += s.length; };

  const str = (): string => {
    const q = src[i++];
    let out = '';
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') {
        const e = src[i + 1];
        const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', '/': '/', '\\': '\\', "'": "'", '"': '"' };
        if (e === 'u' && /^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) { out += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)); i += 6; continue; }
        if (e === undefined || !(e in map)) fail(`Bad escape \\${e ?? ''} in a string`);
        out += map[e!];
        i += 2;
      } else out += src[i++];
    }
    if (src[i] !== q) fail('Unclosed string', i);
    i++;
    return out;
  };

  const selector = (): Sel => {
    ws();
    const c = src[i];
    if (c === "'" || c === '"') return { t: 'name', name: str() };
    if (c === '*') { i++; return { t: 'wild' }; }
    if (c === '?') {
      i++;
      ws();
      // Both "?(@.a > 1)" and "?@.a > 1" are accepted.
      return { t: 'filter', e: or() };
    }
    const n = (): number | undefined => { ws(); const m = sticky(INT); return m === undefined ? undefined : Number(m); };
    const start = n();
    ws();
    if (src[i] !== ':') {
      if (start === undefined) fail(`Expected an index, 'name', * or ?filter${c === undefined ? ' but the query ended' : ` at "${src.slice(i, i + 8)}"`}`);
      return { t: 'index', i: start! };
    }
    i++;
    const end = n();
    ws();
    let step: number | undefined;
    if (src[i] === ':') { i++; step = n(); }
    return { t: 'slice', start, end, step };
  };

  const bracket = (): Sel[] => {
    i++; // [
    const sels = [selector()];
    ws();
    while (src[i] === ',') { i++; sels.push(selector()); ws(); }
    expect(']');
    return sels;
  };

  const segments = (inFilter: boolean): Seg[] => {
    const segs: Seg[] = [];
    for (;;) {
      if (src.startsWith('..', i)) {
        i += 2;
        if (src[i] === '[') segs.push({ desc: true, sels: bracket() });
        else if (src[i] === '*') { i++; segs.push({ desc: true, sels: [{ t: 'wild' }] }); }
        else { const name = sticky(NAME); if (!name) fail('Expected a name, * or [ after ..'); segs.push({ desc: true, sels: [{ t: 'name', name: name! }] }); }
      } else if (src[i] === '.') {
        i++;
        if (src[i] === '*') { i++; segs.push({ desc: false, sels: [{ t: 'wild' }] }); }
        else { const name = sticky(NAME); if (!name) fail('Expected a name or * after .'); segs.push({ desc: false, sels: [{ t: 'name', name: name! }] }); }
      } else if (src[i] === '[') segs.push({ desc: false, sels: bracket() });
      else if (!inFilter && i < src.length && !/\s/.test(src[i])) fail(`Unexpected "${src[i]}"; use .name, ['name'], [index], [*] or [?filter]`);
      else return segs;
    }
  };

  const query = (inFilter: boolean): Query => {
    const root = src[i] as '$' | '@';
    i++;
    return { root, segs: segments(inFilter) };
  };

  const operand = (): Operand | Expr => {
    ws();
    const c = src[i];
    if (c === '(') {
      if (++nest > MAX_NESTING) fail('Filter is nested too deeply');
      i++;
      const e = or();
      expect(')');
      nest--;
      return e;
    }
    if (c === '@' || c === '$') return { t: 'query', q: query(true) };
    if (c === "'" || c === '"') return { t: 'lit', v: str() };
    for (const [w, v] of [['true', true], ['false', false], ['null', null]] as const) if (src.startsWith(w, i) && !/[\w$]/.test(src[i + w.length] ?? '')) { i += w.length; return { t: 'lit', v }; }
    const num = sticky(NUMBER);
    if (num !== undefined) return { t: 'lit', v: toNumber(num) };
    return fail(c === undefined ? 'The filter ended early' : `Unexpected "${c}" in filter; expected @path, $path, a number, 'string', true, false or null`);
  };

  const isExpr = (x: Operand | Expr): x is Expr => x.t !== 'lit' && x.t !== 'query';

  const cmp = (): Expr => {
    ws();
    if (src[i] === '!' && src[i + 1] !== '=') {
      i++;
      if (++nest > MAX_NESTING) fail('Filter is nested too deeply');
      const e: Expr = { t: 'not', e: cmp() };
      nest--;
      return e;
    }
    const at = i;
    const a = operand();
    ws();
    const op = OPS.find((o) => src.startsWith(o, i));
    if (src.startsWith('=~', i)) fail('Regular expression matches (=~) are not supported');
    if (src[i] === '=' && !op) fail('Use == to compare (a single = is not allowed)');
    if (!op) {
      if (isExpr(a)) return a;
      if (a.t === 'query') return { t: 'exists', q: a.q };
      return fail('A literal on its own is not a test; compare it with ==, <, > …', at);
    }
    i += op.length;
    const b = operand();
    if (isExpr(a) || isExpr(b)) fail('Comparisons need a path or a value on each side', at);
    return { t: 'cmp', op, a: a as Operand, b: b as Operand };
  };

  const and = (): Expr => {
    let e = cmp();
    for (ws(); src.startsWith('&&', i); ws()) { i += 2; e = { t: 'and', a: e, b: cmp() }; }
    return e;
  };
  function or(): Expr {
    let e = and();
    for (ws(); src.startsWith('||', i); ws()) { i += 2; e = { t: 'or', a: e, b: and() }; }
    return e;
  }

  ws();
  if (src[i] !== '$') fail('A JSONPath query starts with $');
  const q = query(false);
  ws();
  if (i < src.length) fail(`Unexpected "${src[i]}"`);
  return q;
}

// ---- evaluation ----

const NOTHING = Symbol('nothing');
type Val = Json | typeof NOTHING;

function children(n: Node): Node[] {
  if (Array.isArray(n.value)) return n.value.map((v, i) => ({ path: pathJoin(n.path, i), value: v }));
  if (isObj(n.value)) return [...n.value].map(([k, v]) => ({ path: pathJoin(n.path, k), value: v }));
  return [];
}

function descendants(n: Node, out: Node[] = []): Node[] {
  out.push(n);
  for (const c of children(n)) descendants(c, out);
  return out;
}

function sliceIdx(len: number, s: { start?: number; end?: number; step?: number }): number[] {
  const step = s.step ?? 1;
  const out: number[] = [];
  if (step === 0) return out;
  const norm = (x: number) => (x >= 0 ? x : len + x);
  const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);
  if (step > 0) {
    const lo = clamp(norm(s.start ?? 0), 0, len), hi = clamp(norm(s.end ?? len), 0, len);
    for (let k = lo; k < hi; k += step) out.push(k);
  } else {
    const hi = clamp(norm(s.start ?? len - 1), -1, len - 1), lo = clamp(s.end === undefined ? -1 : norm(s.end), -1, len - 1);
    for (let k = hi; k > lo; k += step) out.push(k);
  }
  return out;
}

function select(sel: Sel, n: Node, root: Json): Node[] {
  const v = n.value;
  switch (sel.t) {
    case 'name':
      if (isObj(v)) return v.has(sel.name) ? [{ path: pathJoin(n.path, sel.name), value: v.get(sel.name)! }] : [];
      // Convenience: .length of an array or string (common in JSONPath tools, not in RFC 9535).
      if (sel.name === 'length' && (Array.isArray(v) || typeof v === 'string')) return [{ path: `${n.path}.length`, value: Array.isArray(v) ? v.length : [...(v as string)].length }];
      return [];
    case 'wild': return children(n);
    case 'index': {
      if (!Array.isArray(v)) return [];
      const k = sel.i < 0 ? v.length + sel.i : sel.i;
      return k >= 0 && k < v.length ? [{ path: pathJoin(n.path, k), value: v[k] }] : [];
    }
    case 'slice': return Array.isArray(v) ? sliceIdx(v.length, sel).map((k) => ({ path: pathJoin(n.path, k), value: v[k] })) : [];
    case 'filter': return children(n).filter((c) => test(sel.e, root, c.value));
  }
}

function run(q: Query, root: Json, cur: Json): Node[] {
  let nodes: Node[] = [{ path: '$', value: q.root === '$' ? root : cur }];
  for (const seg of q.segs) {
    const next: Node[] = [];
    for (const n of nodes) for (const t of seg.desc ? descendants(n) : [n]) for (const sel of seg.sels) next.push(...select(sel, t, root));
    nodes = next;
  }
  return nodes;
}

function value(o: Operand, root: Json, cur: Json): Val {
  if (o.t === 'lit') return o.v;
  const r = run(o.q, root, cur);
  return r.length === 1 ? r[0].value : NOTHING;
}

const canon = (v: Json) => stringify(sortKeysDeep(v), '');
const INTLIKE = /^-?\d+$/;
/** Compare two numbers; whole numbers beyond 2^53 compare exactly. Returns -1, 0 or 1. */
function numCmp(a: Json, b: Json): number {
  const x = String(a), y = String(b);
  if (INTLIKE.test(x) && INTLIKE.test(y)) { const p = BigInt(x), q = BigInt(y); return p < q ? -1 : p > q ? 1 : 0; }
  const p = Number(x), q = Number(y);
  return p < q ? -1 : p > q ? 1 : 0;
}
function equal(a: Val, b: Val): boolean {
  if (a === NOTHING || b === NOTHING) return a === b;
  const k = kindOf(a);
  if (k !== kindOf(b)) return false;
  if (k === 'number') return numCmp(a, b) === 0;
  if (k === 'object' || k === 'array') return canon(a) === canon(b);
  return a === b;
}
/** Ordering for <, <=, >, >=: numbers with numbers, strings with strings; anything else is unordered (null). */
function order(a: Val, b: Val): number | null {
  if (a === NOTHING || b === NOTHING) return null;
  if (kindOf(a) === 'number' && kindOf(b) === 'number') return numCmp(a, b);
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  return null;
}

function test(e: Expr, root: Json, cur: Json): boolean {
  switch (e.t) {
    case 'or': return test(e.a, root, cur) || test(e.b, root, cur);
    case 'and': return test(e.a, root, cur) && test(e.b, root, cur);
    case 'not': return !test(e.e, root, cur);
    case 'exists': return run(e.q, root, cur).length > 0;
    case 'cmp': {
      const a = value(e.a, root, cur), b = value(e.b, root, cur);
      if (e.op === '==') return equal(a, b);
      if (e.op === '!=') return !equal(a, b);
      const o = order(a, b);
      if (o === null) return false;
      return e.op === '<' ? o < 0 : e.op === '<=' ? o <= 0 : e.op === '>' ? o > 0 : o >= 0;
    }
  }
}

/** Run a query. Errors carry the 1-based column in the query. */
export function queryJson(doc: Json, path: string): { nodes: Node[] } | { error: string; col: number } {
  try {
    return { nodes: run(parsePath(path), doc, doc) };
  } catch (e) {
    if (e instanceof QueryError) return { error: e.message, col: e.at + 1 };
    throw e;
  }
}
