// A small syntax highlighter for code screenshots. It is a single-pass scanner per language:
// comments, strings, numbers, keywords, function calls, types and punctuation. Good enough to
// colour a snippet; not a parser (it does not know about regex literals or nested templates).

export type TokType = 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'func' | 'type' | 'punct' | 'tag' | 'attr' | 'prop';
export interface Tok { t: TokType; v: string }

interface Lang {
  label: string;
  keywords: string;
  line?: string[];
  block?: [string, string][];
  quotes?: string;
  multiQuotes?: string[];   // strings that may span lines (``` ` ```, """)
  ci?: boolean;             // case-insensitive keywords (SQL)
  ident?: RegExp;
  noTypes?: boolean;        // don't colour Capitalised words as types
}

const C_LIKE_BLOCK: [string, string][] = [['/*', '*/']];
const JS_KW = 'break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await null undefined true false';

export const LANGS: Record<string, Lang> = {
  typescript: { label: 'TypeScript', keywords: `${JS_KW} as interface type enum implements private public protected readonly declare namespace keyof infer satisfies abstract`, line: ['//'], block: C_LIKE_BLOCK, quotes: `'"`, multiQuotes: ['`'] },
  javascript: { label: 'JavaScript', keywords: JS_KW, line: ['//'], block: C_LIKE_BLOCK, quotes: `'"`, multiQuotes: ['`'] },
  python: { label: 'Python', keywords: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case self print', line: ['#'], quotes: `'"`, multiQuotes: ['"""', "'''"] },
  html: { label: 'HTML / XML', keywords: '' },
  css: { label: 'CSS', keywords: '!important @media @import @supports @keyframes @font-face @layer @container from to and not only', block: C_LIKE_BLOCK, quotes: `'"`, ident: /^[@A-Za-z_-][\w-]*/, noTypes: true },
  json: { label: 'JSON', keywords: 'true false null', quotes: '"', noTypes: true },
  bash: { label: 'Shell (Bash)', keywords: 'if then else elif fi for while until do done case esac in function return exit export local readonly echo cd sudo set unset source', line: ['#'], quotes: `'"`, noTypes: true },
  sql: { label: 'SQL', keywords: 'select from where and or not insert into values update set delete create table alter drop index view join left right inner outer full on as group by order having limit offset distinct union all case when then else end null is in like between exists primary key foreign references default unique asc desc count sum avg min max with returning varchar int integer text boolean date timestamp', line: ['--'], block: C_LIKE_BLOCK, quotes: `'"`, ci: true, noTypes: true },
  go: { label: 'Go', keywords: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false string int int64 float64 bool byte error rune', line: ['//'], block: C_LIKE_BLOCK, quotes: `'"`, multiQuotes: ['`'] },
  rust: { label: 'Rust', keywords: 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while Some None Ok Err', line: ['//'], block: C_LIKE_BLOCK, quotes: '"' },
  java: { label: 'Java / C#', keywords: 'abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new null package private protected public return short static super switch synchronized this throw throws try void volatile while true false var using namespace string bool async await', line: ['//'], block: C_LIKE_BLOCK, quotes: `'"` },
  c: { label: 'C / C++', keywords: 'auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while class namespace public private protected template typename using new delete true false nullptr bool #include #define #ifdef #ifndef #endif #if #else #pragma', line: ['//'], block: C_LIKE_BLOCK, quotes: `'"`, ident: /^#?[A-Za-z_]\w*/ },
  php: { label: 'PHP', keywords: 'abstract and array as break case catch class const continue declare default do echo else elseif empty extends final finally fn for foreach function global if implements include instanceof interface isset list match namespace new null or print private protected public require return static switch throw trait try use var while true false', line: ['//', '#'], block: C_LIKE_BLOCK, quotes: `'"`, ident: /^\$?[A-Za-z_]\w*/ },
  plain: { label: 'Plain text', keywords: '' },
};

const kwCache = new Map<string, Set<string>>();
function keywordSet(id: string, l: Lang): Set<string> {
  let s = kwCache.get(id);
  if (!s) { s = new Set(l.keywords.split(' ').filter(Boolean).map((k) => (l.ci ? k.toLowerCase() : k))); kwCache.set(id, s); }
  return s;
}

const NUM = /^(0x[\da-f_]+|0b[01_]+|(\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(e[+-]?\d+)?)[a-z]*/i;
const ID = /^[A-Za-z_$][\w$]*/;

function push(out: Tok[], t: TokType, v: string) {
  const last = out[out.length - 1];
  if (last && last.t === t && (t === 'plain' || t === 'punct')) last.v += v; else out.push({ t, v });
}

/** Scan up to the closing quote, honouring backslash escapes. Single-line strings stop at a newline. */
function readString(src: string, i: number, q: string, multi: boolean): number {
  let j = i + q.length;
  while (j < src.length) {
    if (src[j] === '\\') { j += 2; continue; }
    if (src.startsWith(q, j)) return j + q.length;
    if (!multi && src[j] === '\n') return j;
    j++;
  }
  return src.length;
}

function tokenizeMarkup(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      const j = end < 0 ? src.length : end + 3;
      push(out, 'comment', src.slice(i, j)); i = j; continue;
    }
    const tag = /^<\/?[A-Za-z!?][\w:.-]*/.exec(src.slice(i, i + 200));
    if (tag) {
      const name = tag[0].replace(/^<\/?/, '');
      push(out, 'punct', tag[0].slice(0, tag[0].length - name.length));
      push(out, 'tag', name);
      i += tag[0].length;
      while (i < src.length && src[i] !== '>' && !src.startsWith('/>', i)) {
        const ws = /^\s+/.exec(src.slice(i, i + 200));
        if (ws) { push(out, 'plain', ws[0]); i += ws[0].length; continue; }
        if (src[i] === '"' || src[i] === "'") { const j = readString(src, i, src[i], true); push(out, 'string', src.slice(i, j)); i = j; continue; }
        const attr = /^[^\s=>/"']+/.exec(src.slice(i, i + 200));
        if (attr) { push(out, 'attr', attr[0]); i += attr[0].length; continue; }
        push(out, 'punct', src[i]); i++;
      }
      if (src.startsWith('/>', i)) { push(out, 'punct', '/>'); i += 2; } else if (src[i] === '>') { push(out, 'punct', '>'); i++; }
      continue;
    }
    const text = /^[^<]+/.exec(src.slice(i));
    if (text) { push(out, 'plain', text[0]); i += text[0].length; } else { push(out, 'plain', src[i]); i++; }
  }
  return out;
}

/** Split code into coloured tokens. Concatenating the `v`s gives back the input exactly. */
export function tokenize(src: string, lang: string): Tok[] {
  const id = LANGS[lang] ? lang : 'plain';
  if (id === 'plain') return src ? [{ t: 'plain', v: src }] : [];
  if (id === 'html') return tokenizeMarkup(src);
  const l = LANGS[id];
  const kw = keywordSet(id, l);
  const ident = l.ident ?? ID;
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i, i + 400);
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      const ws = /^\s+/.exec(rest)![0]; push(out, 'plain', ws); i += ws.length; continue;
    }
    const block = l.block?.find(([a]) => src.startsWith(a, i));
    if (block) {
      const end = src.indexOf(block[1], i + block[0].length);
      const j = end < 0 ? src.length : end + block[1].length;
      push(out, 'comment', src.slice(i, j)); i = j; continue;
    }
    if (l.line?.some((p) => src.startsWith(p, i)) && !(id === 'bash' && c === '#' && i > 0 && /\S/.test(src[i - 1]))) {
      const end = src.indexOf('\n', i);
      const j = end < 0 ? src.length : end;
      push(out, 'comment', src.slice(i, j)); i = j; continue;
    }
    const mq = l.multiQuotes?.find((q) => src.startsWith(q, i));
    if (mq || l.quotes?.includes(c)) {
      const q = mq ?? c;
      const j = readString(src, i, q, !!mq);
      const after = /^\s*:/.test(src.slice(j, j + 20));
      push(out, (id === 'json' || id === 'css') && after ? 'prop' : 'string', src.slice(i, j)); i = j; continue;
    }
    if (id === 'css' && c === '#' && /^#[\da-f]{3,8}\b/i.test(rest)) {
      const m = /^#[\da-f]{3,8}/i.exec(rest)![0]; push(out, 'number', m); i += m.length; continue;
    }
    if (id === 'bash' && c === '$') {
      const m = /^\$(\{[^}\n]*\}|[A-Za-z_]\w*|[@#?*!$0-9])?/.exec(rest)![0]; push(out, 'prop', m); i += m.length; continue;
    }
    const prev = i > 0 ? src[i - 1] : ' ';
    if (/[\d.]/.test(c) && !/[\w$]/.test(prev)) {
      const m = NUM.exec(rest);
      if (m && m[0] !== '.') { push(out, 'number', m[0]); i += m[0].length; continue; }
    }
    const m = ident.exec(rest);
    if (m) {
      const word = m[0];
      const next = src.slice(i + word.length, i + word.length + 40);
      let t: TokType = 'plain';
      if (kw.has(l.ci ? word.toLowerCase() : word)) t = 'keyword';
      else if (id === 'css' && /^\s*:/.test(next) && !/^\s*:[\w-]+\s*[{,]/.test(next)) t = 'prop';
      else if (/^\s*\(/.test(next)) t = 'func';
      else if (!l.noTypes && /^[A-Z]/.test(word)) t = 'type';
      push(out, t, word); i += word.length; continue;
    }
    push(out, 'punct', c); i++;
  }
  return out;
}

/** Tokens split into lines (newlines removed). An empty input gives one empty line. */
export function toLines(tokens: Tok[]): Tok[][] {
  const lines: Tok[][] = [[]];
  for (const tok of tokens) {
    const parts = tok.v.split('\n');
    parts.forEach((p, k) => {
      if (k > 0) lines.push([]);
      if (p) lines[lines.length - 1].push({ t: tok.t, v: p });
    });
  }
  return lines;
}

/** Expand tabs to spaces, drop \r, trim trailing blank lines, and remove the common indent. */
export function prepare(code: string, tabWidth: number): string {
  const lines = code.replace(/\r\n?/g, '\n').split('\n').map((l) => {
    let col = 0, s = '';
    for (const ch of l) {
      if (ch === '\t') { const n = tabWidth - (col % tabWidth); s += ' '.repeat(n); col += n; } else { s += ch; col++; }
    }
    return s.replace(/\s+$/, '');
  });
  while (lines.length > 1 && !lines[lines.length - 1]) lines.pop();
  while (lines.length > 1 && !lines[0]) lines.shift();
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
  return Number.isFinite(indent) && indent > 0 ? lines.map((l) => l.slice(indent)).join('\n') : lines.join('\n');
}

export const MAX_LINES = 400;
export const MAX_COLS = 240;

export function validate(code: string): string | null {
  if (!code.trim()) return 'Paste some code to make an image.';
  const lines = code.split('\n');
  if (lines.length > MAX_LINES) return `That's ${lines.length} lines; an image fits ${MAX_LINES} at most. Pick the part that matters.`;
  if (lines.some((l) => l.length > MAX_COLS)) return `A line is longer than ${MAX_COLS} characters. Wrap it, or it will be unreadable in an image.`;
  return null;
}

export interface Theme { id: string; label: string; dark: boolean; bg: string; chrome: string; gutter: string; colors: Record<TokType, string> }
export const THEMES: Theme[] = [
  { id: 'night', label: 'Night', dark: true, bg: '#0f172a', chrome: '#1e293b', gutter: '#475569',
    colors: { plain: '#e2e8f0', keyword: '#c084fc', string: '#86efac', number: '#fdba74', comment: '#64748b', func: '#7dd3fc', type: '#fcd34d', punct: '#94a3b8', tag: '#f472b6', attr: '#fcd34d', prop: '#7dd3fc' } },
  { id: 'dusk', label: 'Dusk', dark: true, bg: '#1e1b2e', chrome: '#2a2640', gutter: '#5b5677',
    colors: { plain: '#ede9fe', keyword: '#f472b6', string: '#a7f3d0', number: '#fca5a5', comment: '#7c7395', func: '#93c5fd', type: '#fde68a', punct: '#a5a1c2', tag: '#f9a8d4', attr: '#fde68a', prop: '#93c5fd' } },
  { id: 'day', label: 'Day', dark: false, bg: '#ffffff', chrome: '#f1f3f5', gutter: '#9aa1ab',
    colors: { plain: '#1f2329', keyword: '#7c3aed', string: '#15803d', number: '#c2410c', comment: '#6b7280', func: '#1d4ed8', type: '#b45309', punct: '#4b5563', tag: '#be185d', attr: '#b45309', prop: '#0369a1' } },
  { id: 'paper', label: 'Paper', dark: false, bg: '#fbf7ef', chrome: '#f0e9db', gutter: '#a89b88',
    colors: { plain: '#3b3228', keyword: '#9a3412', string: '#4d7c0f', number: '#b45309', comment: '#8c7f6e', func: '#1e40af', type: '#7e22ce', punct: '#6b5e4f', tag: '#9a3412', attr: '#7e22ce', prop: '#1e40af' } },
];

export const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

/** Box sizes for the window around the code, all in CSS pixels before export scaling. */
export function frame(o: { codeW: number; lines: number; fontSize: number; lineNumbers: boolean; chrome: boolean; padding: number; digitW: number }) {
  const lineH = Math.round(o.fontSize * 1.6);
  const inner = Math.round(o.fontSize * 1.5);
  const gutter = o.lineNumbers ? Math.ceil(String(o.lines).length * o.digitW + o.fontSize * 1.2) : 0;
  const bar = o.chrome ? Math.round(o.fontSize * 2.6) : 0;
  const winW = Math.ceil(inner * 2 + gutter + o.codeW);
  const winH = bar + inner * 2 + lineH * o.lines;
  return { lineH, inner, gutter, bar, winW, winH, w: winW + o.padding * 2, h: winH + o.padding * 2 };
}
