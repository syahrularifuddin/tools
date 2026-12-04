// Semantic Versioning 2.0.0 parsing and precedence, plus npm-style bumps and ranges.

export type Ident = string | number;
export interface SemVer { major: number; minor: number; patch: number; pre: Ident[]; build: string[] }

const NUM = '0|[1-9]\\d*';
const PRE_ID = `(?:${NUM}|\\d*[a-zA-Z-][0-9a-zA-Z-]*)`;
const FULL = new RegExp(`^(${NUM})\\.(${NUM})\\.(${NUM})(?:-(${PRE_ID}(?:\\.${PRE_ID})*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$`);

const ident = (s: string): Ident => (/^\d+$/.test(s) ? Number(s) : s);

/** Strict SemVer 2.0.0; a leading "v" or "=" (common in tags) is allowed and dropped. */
export function parse(input: string): SemVer | null {
  const m = FULL.exec(input.trim().replace(/^[v=]/, ''));
  if (!m) return null;
  const [major, minor, patch] = [m[1], m[2], m[3]].map(Number);
  if (![major, minor, patch].every(Number.isSafeInteger)) return null;
  const pre = m[4] ? m[4].split('.').map(ident) : [];
  if (pre.some((x) => typeof x === 'number' && !Number.isSafeInteger(x))) return null;
  return { major, minor, patch, pre, build: m[5] ? m[5].split('.') : [] };
}

/** Why a string is not a valid version, in plain words. */
export function explainInvalid(input: string): string {
  const s = input.trim().replace(/^[v=]/, '');
  if (!s) return 'Enter a version such as 1.4.2.';
  const core = s.split(/[-+]/)[0];
  const parts = core.split('.');
  if (parts.length !== 3) return `Needs exactly three numbers, MAJOR.MINOR.PATCH (found ${parts.length}).`;
  if (parts.some((p) => !/^\d+$/.test(p))) return 'MAJOR, MINOR and PATCH must be whole numbers.';
  if (parts.some((p) => /^0\d/.test(p))) return 'Numbers must not have leading zeros (01 is not allowed).';
  if (parts.some((p) => !Number.isSafeInteger(Number(p)))) return 'A number is too large.';
  if (/-(\+|$)/.test(s.slice(core.length))) return 'A "-" must be followed by a pre-release identifier.';
  if (/\+$/.test(s)) return 'A "+" must be followed by build metadata.';
  return 'Pre-release and build parts may only use letters, digits and hyphens, separated by dots; numeric pre-release parts must not have leading zeros, and no part may be empty.';
}

export const format = (v: SemVer, withBuild = false) =>
  `${v.major}.${v.minor}.${v.patch}${v.pre.length ? '-' + v.pre.join('.') : ''}${withBuild && v.build.length ? '+' + v.build.join('.') : ''}`;

function cmpIdent(a: Ident, b: Ident): number {
  const an = typeof a === 'number', bn = typeof b === 'number';
  if (an && bn) return a === b ? 0 : a < b ? -1 : 1;
  if (an) return -1; // numeric identifiers have lower precedence
  if (bn) return 1;
  return a === b ? 0 : a < b ? -1 : 1; // ASCII order
}

/** Precedence: -1, 0 or 1. Build metadata is ignored. */
export function compare(a: SemVer, b: SemVer): number {
  for (const k of ['major', 'minor', 'patch'] as const) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
  if (!a.pre.length || !b.pre.length) return a.pre.length ? -1 : b.pre.length ? 1 : 0;
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    if (i >= a.pre.length) return -1;
    if (i >= b.pre.length) return 1;
    const c = cmpIdent(a.pre[i], b.pre[i]);
    if (c) return c;
  }
  return 0;
}

/** The highest part that differs, as npm's semver.diff names it. */
export function diff(a: SemVer, b: SemVer): string {
  if (compare(a, b) === 0) return a.build.join('.') === b.build.join('.') ? 'none' : 'build metadata only';
  const pre = a.pre.length || b.pre.length;
  const part = a.major !== b.major ? 'major' : a.minor !== b.minor ? 'minor' : a.patch !== b.patch ? 'patch' : '';
  return part ? (pre ? 'pre' : '') + part : 'prerelease';
}

export type Release = 'major' | 'minor' | 'patch' | 'premajor' | 'preminor' | 'prepatch' | 'prerelease';
export const releases: Release[] = ['major', 'minor', 'patch', 'premajor', 'preminor', 'prepatch', 'prerelease'];

/** Bump like `npm version <release> --preid <id>`. */
export function inc(v: SemVer, release: Release, preid = ''): SemVer {
  const r: SemVer = { ...v, pre: [...v.pre], build: [] };
  const pre = () => {
    if (!r.pre.length) r.pre = [0];
    else {
      let i = r.pre.length - 1;
      while (i >= 0 && typeof r.pre[i] !== 'number') i--;
      if (i >= 0) r.pre[i] = (r.pre[i] as number) + 1;
      else r.pre.push(0);
    }
    if (preid && !(r.pre[0] === ident(preid) && typeof r.pre[1] === 'number')) r.pre = [ident(preid), 0];
  };
  switch (release) {
    case 'major':
      if (r.minor !== 0 || r.patch !== 0 || !r.pre.length) r.major++;
      r.minor = 0; r.patch = 0; r.pre = [];
      break;
    case 'minor':
      if (r.patch !== 0 || !r.pre.length) r.minor++;
      r.patch = 0; r.pre = [];
      break;
    case 'patch':
      if (!r.pre.length) r.patch++;
      r.pre = [];
      break;
    case 'premajor': r.major++; r.minor = 0; r.patch = 0; r.pre = []; pre(); break;
    case 'preminor': r.minor++; r.patch = 0; r.pre = []; pre(); break;
    case 'prepatch': r.patch++; r.pre = []; pre(); break;
    case 'prerelease':
      if (!r.pre.length) r.patch++;
      pre();
      break;
  }
  return r;
}

export function validPreid(id: string): boolean {
  return id === '' || new RegExp(`^${PRE_ID}$`).test(id);
}

// ---------- ranges (npm syntax) ----------

type Op = '<' | '<=' | '>' | '>=' | '=';
export interface Comparator { op: Op; v: SemVer }
/** A range is an OR of sets; each set is an AND of comparators (empty set = any version). */
export type Range = Comparator[][];

const XR = /^[v=]?(\d+|[xX*])(?:\.(\d+|[xX*])(?:\.(\d+|[xX*])(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?)?)?$/;
const V = (major: number, minor: number, patch: number, pre: Ident[] = []): SemVer => ({ major, minor, patch, pre, build: [] });
const isX = (s: string | undefined) => s === undefined || /^[xX*]$/.test(s);
const NONE: Comparator = { op: '<', v: V(0, 0, 0, [0]) }; // matches nothing

interface Partial { M: number | null; m: number | null; p: number | null; pre: Ident[] }

function partial(s: string): Partial | null {
  if (s === '' || s === '*' || /^[xX]$/.test(s)) return { M: null, m: null, p: null, pre: [] };
  const r = XR.exec(s);
  if (!r) return null;
  const M = isX(r[1]) ? null : Number(r[1]);
  const m = M === null || isX(r[2]) ? null : Number(r[2]);
  const p = m === null || isX(r[3]) ? null : Number(r[3]);
  let pre: Ident[] = [];
  if (r[4]) {
    if (p === null) return null;
    const v = parse(`${M}.${m}.${p}-${r[4]}`);
    if (!v) return null;
    pre = v.pre;
  }
  if ([M, m, p].some((x) => x !== null && !Number.isSafeInteger(x))) return null;
  return { M, m, p, pre };
}

function desugar(tok: string): Comparator[] | null {
  const m = /^(\^|~>?|<=?|>=?|=)?(.*)$/.exec(tok)!;
  const op = m[1] ?? '';
  const x = partial(m[2]);
  if (!x) return null;
  const { M, m: mi, p, pre } = x;
  const ge = (v: SemVer): Comparator => ({ op: '>=', v });
  const lt = (v: SemVer): Comparator => ({ op: '<', v });
  if (op === '^') {
    if (M === null) return [];
    const lo = ge(V(M, mi ?? 0, p ?? 0, pre));
    if (M > 0 || mi === null) return [lo, lt(V(M + 1, 0, 0, [0]))];
    if (mi > 0 || p === null) return [lo, lt(V(0, mi + 1, 0, [0]))];
    return [lo, lt(V(0, 0, p + 1, [0]))];
  }
  if (op === '~' || op === '~>') {
    if (M === null) return [];
    const lo = ge(V(M, mi ?? 0, p ?? 0, pre));
    return mi === null ? [lo, lt(V(M + 1, 0, 0, [0]))] : [lo, lt(V(M, mi + 1, 0, [0]))];
  }
  if (op === '' || op === '=') {
    if (M === null) return [];
    if (mi === null) return [ge(V(M, 0, 0)), lt(V(M + 1, 0, 0, [0]))];
    if (p === null) return [ge(V(M, mi, 0)), lt(V(M, mi + 1, 0, [0]))];
    return [{ op: '=', v: V(M, mi, p, pre) }];
  }
  // <, <=, >, >= with a partial version
  if (M === null) return op === '>=' || op === '<=' ? [] : [NONE];
  if (p !== null) return [{ op: op as Op, v: V(M, mi!, p, pre) }];
  const next = mi === null ? V(M + 1, 0, 0) : V(M, mi + 1, 0);
  const floor = V(M, mi ?? 0, 0);
  if (op === '>') return [ge(next)];
  if (op === '>=') return [ge(floor)];
  if (op === '<') return [lt(V(floor.major, floor.minor, 0, [0]))];
  return [lt(V(next.major, next.minor, 0, [0]))]; // <=
}

function hyphen(a: string, b: string): Comparator[] | null {
  const x = partial(a), y = partial(b);
  if (!x || !y) return null;
  const out: Comparator[] = [];
  if (x.M !== null) out.push({ op: '>=', v: V(x.M, x.m ?? 0, x.p ?? 0, x.pre) });
  if (y.M !== null) {
    if (y.m === null) out.push({ op: '<', v: V(y.M + 1, 0, 0, [0]) });
    else if (y.p === null) out.push({ op: '<', v: V(y.M, y.m + 1, 0, [0]) });
    else out.push({ op: '<=', v: V(y.M, y.m, y.p, y.pre) });
  }
  return out;
}

export function parseRange(input: string): Range | null {
  const sets: Range = [];
  for (const raw of input.split('||')) {
    const part = raw.trim().replace(/(\^|~>?|[<>]=?|=)\s+/g, '$1');
    const h = /^(\S+)\s+-\s+(\S+)$/.exec(part);
    if (h) {
      const c = hyphen(h[1], h[2]);
      if (!c) return null;
      sets.push(c);
      continue;
    }
    const set: Comparator[] = [];
    for (const tok of part ? part.split(/\s+/) : []) {
      const c = desugar(tok);
      if (!c) return null;
      set.push(...c);
    }
    sets.push(set);
  }
  return sets;
}

function test(c: Comparator, v: SemVer): boolean {
  const d = compare(v, c.v);
  return c.op === '=' ? d === 0 : c.op === '<' ? d < 0 : c.op === '<=' ? d <= 0 : c.op === '>' ? d > 0 : d >= 0;
}

/** npm rule: a pre-release only matches if some comparator in the set is a pre-release of the same MAJOR.MINOR.PATCH. */
export function satisfies(v: SemVer, range: Range): boolean {
  return range.some((set) => set.every((c) => test(c, v)) &&
    (!v.pre.length || set.some((c) => c.v.pre.length > 0 && c.v.major === v.major && c.v.minor === v.minor && c.v.patch === v.patch)));
}

export function maxSatisfying(vs: SemVer[], range: Range): SemVer | null {
  let best: SemVer | null = null;
  for (const v of vs) if (satisfies(v, range) && (!best || compare(v, best) > 0)) best = v;
  return best;
}

export const showRange = (r: Range) =>
  r.map((set) => (set.length ? set.map((c) => `${c.op === '=' ? '' : c.op}${format(c.v)}`).join(' ') : '* (any version)')).join(' || ');
