// A small CSS tokenizer + block parser for formatting and minifying. Strings, url(…) and
// comments are kept as single tokens so their contents are never changed. Nothing is evaluated.
import { lineCol, problemAt, type Problem } from '../json-studio/logic';

type Tok = { t: 'ws' | 'comment' | 'str' | '{' | '}' | ';' | 'x'; v: string; at: number };

export type CssNode =
  | { t: 'block'; prelude: Tok[]; body: CssNode[]; at: number }
  | { t: 'stmt'; toks: Tok[] }
  | { t: 'comment'; v: string };

class Fail extends Error { constructor(m: string, public at: number) { super(m); } }

function tokenize(css: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < css.length) {
    const c = css[i], at = i;
    if (/\s/.test(c)) { while (i < css.length && /\s/.test(css[i])) i++; toks.push({ t: 'ws', v: ' ', at }); }
    else if (c === '/' && css[i + 1] === '*') {
      const e = css.indexOf('*/', i + 2);
      if (e === -1) throw new Fail('Unclosed comment: missing */', at);
      i = e + 2;
      toks.push({ t: 'comment', v: css.slice(at, i), at });
    } else if (c === '"' || c === "'") {
      i++;
      while (i < css.length && css[i] !== c) {
        if (css[i] === '\\') i++;
        else if (css[i] === '\n') throw new Fail('Unclosed string: a line break comes before the closing quote', at);
        i++;
      }
      if (i >= css.length) throw new Fail('Unclosed string', at);
      i++;
      toks.push({ t: 'str', v: css.slice(at, i), at });
    } else if (/^url\(\s*[^'"\s)]/i.test(css.slice(i, i + 200))) {
      const e = css.indexOf(')', i);
      if (e === -1) throw new Fail('Unclosed url(', at);
      i = e + 1;
      toks.push({ t: 'str', v: css.slice(at, i).replace(/^url\(\s+/i, 'url(').replace(/\s+\)$/, ')'), at });
    } else if (c === '{' || c === '}' || c === ';') { i++; toks.push({ t: c, v: c, at }); }
    else if (c === '\\') { i += 2; toks.push({ t: 'x', v: css.slice(at, i), at }); }
    else {
      i++;
      while (i < css.length && !/[\s{};"'\\]/.test(css[i]) && !(css[i] === '/' && css[i + 1] === '*') && !/^url\(/i.test(css.slice(i, i + 4))) i++;
      toks.push({ t: 'x', v: css.slice(at, i), at });
    }
  }
  return toks;
}

function parse(toks: Tok[]): CssNode[] {
  let k = 0;
  const block = (depth: number, open: number): CssNode[] => {
    if (depth > 500) throw new Fail('Blocks are nested too deeply', toks[k]?.at ?? 0);
    const out: CssNode[] = [];
    let acc: Tok[] = [];
    const flush = () => { if (acc.some((x) => x.t !== 'ws')) out.push({ t: 'stmt', toks: acc }); acc = []; };
    while (k < toks.length) {
      const tk = toks[k++];
      if (tk.t === 'comment' && !acc.some((x) => x.t !== 'ws')) { acc = []; out.push({ t: 'comment', v: tk.v }); }
      else if (tk.t === ';') flush();
      else if (tk.t === '{') { const prelude = acc; acc = []; out.push({ t: 'block', prelude, body: block(depth + 1, tk.at), at: tk.at }); }
      else if (tk.t === '}') {
        if (open < 0) throw new Fail("Unexpected '}' with no matching '{'", tk.at);
        flush();
        return out;
      } else acc.push(tk);
    }
    if (open >= 0) throw new Fail("Missing '}' for the block opened here", open);
    flush();
    return out;
  };
  return block(0, -1);
}

export function parseCss(css: string): { nodes: CssNode[] } | { problem: Problem } {
  try {
    return { nodes: parse(tokenize(css)) };
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    const p = lineCol(css, e.at);
    return { problem: problemAt(css, e.message, p.line, p.col) };
  }
}

/** Tokens → text with whitespace collapsed (strings untouched). `minify` drops comments except /*! … *\/. */
function text(toks: Tok[], minify: boolean): string {
  let s = '', gap = false;
  for (const t of toks) {
    if (t.t === 'ws' || (t.t === 'comment' && minify && !t.v.startsWith('/*!'))) { gap = true; continue; }
    if (gap && s) s += ' ';
    s += t.v;
    gap = false;
  }
  return s;
}

// Remove spaces around some punctuation outside strings: split on string/url tokens first.
function squeeze(s: string, re: RegExp): string {
  return s.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\))/i).map((part, n) => (n % 2 ? part : part.replace(re, (_m, ...g: unknown[]) => g.slice(0, -2).filter((x) => typeof x === 'string').join('')))).join('');
}

const isAt = (s: string) => s.startsWith('@');

/** Split a selector list at top-level commas (not inside :is(…), [a=","] or strings). */
export function splitSelectors(s: string): string[] {
  const out: string[] = [];
  let depth = 0, q = '', start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) { out.push(s.slice(start, i).trim()); start = i + 1; }
  }
  out.push(s.slice(start).trim());
  return out.filter(Boolean);
}

function decl(s: string, minify: boolean): string {
  const m = /^(--[\w-]*|[-\w*_]+)\s*:\s*/.exec(s);
  if (!m) return minify ? squeeze(s, /\s*([,;])\s*/g) : s;
  const name = m[1], value = s.slice(m[0].length);
  if (!minify) return `${name}: ${value}`;
  return `${name}:${squeeze(value, /\s*(,|!)\s*|(\()\s+|\s+(\))/g)}`;
}

export function formatCss(nodes: CssNode[], indent: string): string {
  const lines: string[] = [];
  const walk = (list: CssNode[], ind: string) => {
    list.forEach((n, idx) => {
      if (idx > 0 && ((n.t === 'block' && list[idx - 1].t !== 'comment') || (n.t === 'comment' && !ind))) lines.push('');
      if (n.t === 'comment') lines.push(ind + n.v);
      else if (n.t === 'stmt') lines.push(`${ind}${decl(text(n.toks, false), false)};`);
      else {
        const pre = text(n.prelude, false);
        const head = isAt(pre) || !pre ? pre : splitSelectors(pre).join(`,\n${ind}`);
        if (!n.body.length) lines.push(`${ind}${head} {}`);
        else {
          lines.push(`${ind}${head} {`);
          walk(n.body, ind + indent);
          lines.push(`${ind}}`);
        }
      }
    });
  };
  walk(nodes, '');
  while (lines[0] === '') lines.shift();
  return lines.join('\n') + '\n';
}

export function minifyCss(nodes: CssNode[]): string {
  const walk = (list: CssNode[]): string => list.map((n, idx) => {
    if (n.t === 'comment') return n.v.startsWith('/*!') ? n.v : '';
    if (n.t === 'stmt') {
      const s = text(n.toks, true);
      const isLast = idx === list.length - 1 || list.slice(idx + 1).every((x) => x.t === 'comment' && !x.v.startsWith('/*!'));
      return decl(s, true) + (isLast ? '' : ';');
    }
    let pre = text(n.prelude, true);
    pre = isAt(pre)
      ? squeeze(pre, /\s*(,)\s*|(\()\s+|\s+(\))|(:)\s+/g)
      : squeeze(pre, /\s*([,>~+])\s*|(\()\s+|\s+(\))/g);
    return `${pre}{${walk(n.body)}}`;
  }).join('');
  return walk(nodes);
}
