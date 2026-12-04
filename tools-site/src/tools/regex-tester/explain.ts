// Plain-English token list for a pattern. Its own module so the page loads it only when the explanation is opened.

export interface Token { text: string; desc: string; depth: number }

const ESC: Record<string, string> = {
  d: 'a digit (0–9)', D: 'any character except a digit', w: 'a word character (letter, digit or _)', W: 'any character except a word character',
  s: 'whitespace (space, tab, line break…)', S: 'any character except whitespace', b: 'a word boundary', B: 'not a word boundary',
  n: 'a line feed', r: 'a carriage return', t: 'a tab', v: 'a vertical tab', f: 'a form feed', '0': 'a NUL character',
};

function quantDesc(q: string): string {
  const lazy = q.length > 1 && q.endsWith('?') ? ', as few times as possible' : '';
  const core = lazy ? q.slice(0, -1) : q;
  if (core === '*') return `zero or more times${lazy}`;
  if (core === '+') return `one or more times${lazy}`;
  if (core === '?') return `optional (zero or one time)${lazy}`;
  const m = /^\{(\d+)(,(\d*))?\}$/.exec(core);
  if (!m) return 'repeat';
  if (!m[2]) return `exactly ${m[1]} time${m[1] === '1' ? '' : 's'}`;
  if (!m[3]) return `${m[1]} or more times${lazy}`;
  return `between ${m[1]} and ${m[3]} times${lazy}`;
}

function escapeDesc(seq: string): string {
  const c = seq[1];
  if (c in ESC) return ESC[c];
  if (/^\\[pP]\{/.test(seq)) return `${c === 'P' ? 'not a' : 'a'} character with Unicode property ${seq.slice(3, -1)}`;
  if (c === 'k') return `the same text as group "${seq.slice(3, -1)}" matched`;
  if (/^\\[1-9]/.test(seq)) return `the same text as group ${seq.slice(1)} matched`;
  if (c === 'x' || c === 'u') return `the character U+${seq.replace(/^\\[xu]\{?|\}$/g, '').toUpperCase().padStart(4, '0')}`;
  if (c === 'c') return `control character Ctrl+${seq[2]}`;
  return `the character "${c}"`;
}

/** Read one escape sequence starting at i (src[i] === '\\'). */
function readEscape(src: string, i: number): string {
  const rest = src.slice(i);
  const m = /^\\(?:[pPk]\{[^}]*\}|k<[^>]*>|x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|c[A-Za-z]|[1-9]\d*|[\s\S])/.exec(rest);
  return m ? m[0] : '\\';
}

/** Split a pattern into tokens with a plain-English description each. */
export function explainRegex(src: string): Token[] {
  const out: Token[] = [];
  let depth = 0;
  let lit = '';
  const flush = () => { if (lit) { out.push({ text: lit, desc: `the text "${lit}"`, depth }); lit = ''; } };
  const push = (text: string, desc: string, d = depth) => { flush(); out.push({ text, desc, depth: d }); };
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const q = /^(?:[*+?]|\{\d+(?:,\d*)?\})\??/.exec(src.slice(i))?.[0];
    if (q && (out.length || lit)) {
      // A quantifier applies to the last single character of a literal run.
      if (lit.length > 1) { const last = [...lit].pop()!; lit = lit.slice(0, -last.length); flush(); lit = last; }
      flush();
      out.push({ text: q, desc: `…${quantDesc(q)}`, depth });
      i += q.length;
      continue;
    }
    if (c === '\\') {
      const e = readEscape(src, i);
      if (/^\\[\^$\\.*+?()[\]{}|/-]$/.test(e)) { lit += e[1]; i += 2; continue; }
      push(e, escapeDesc(e));
      i += e.length;
      continue;
    }
    if (c === '[') {
      let j = i + 1;
      if (src[j] === '^') j++;
      if (src[j] === ']') j++;
      let nest = 0;
      while (j < src.length && (src[j] !== ']' || nest > 0)) {
        if (src[j] === '\\') j++;
        else if (src[j] === '[') nest++;
        else if (src[j] === ']') nest--;
        j++;
      }
      const cls = src.slice(i, j + 1);
      const neg = cls.startsWith('[^');
      const body = cls.slice(neg ? 2 : 1, -1);
      push(cls, `${neg ? 'any character except' : 'one character from'}: ${body || '(nothing)'}`);
      i = j + 1;
      continue;
    }
    if (c === '(') {
      const head = /^\((?:\?(?::|=|!|<=|<!|<[^>]+>|[ims-]+:))?/.exec(src.slice(i))![0];
      const kind = head === '(' ? 'capture group'
        : head === '(?:' ? 'non-capturing group'
          : head === '(?=' ? 'lookahead: followed by'
            : head === '(?!' ? 'negative lookahead: not followed by'
              : head === '(?<=' ? 'lookbehind: preceded by'
                : head === '(?<!' ? 'negative lookbehind: not preceded by'
                  : head.startsWith('(?<') ? `named capture group "${head.slice(3, -1)}"` : `group with modifiers ${head.slice(2, -1)}`;
      push(head, `start of ${kind}`);
      depth++;
      i += head.length;
      continue;
    }
    if (c === ')') { flush(); depth = Math.max(0, depth - 1); push(')', 'end of group'); i++; continue; }
    if (c === '|') { push('|', 'or', Math.max(0, depth - 1)); i++; continue; }
    if (c === '^') { push('^', 'start of the text (or line, with the m flag)'); i++; continue; }
    if (c === '$') { push('$', 'end of the text (or line, with the m flag)'); i++; continue; }
    if (c === '.') { push('.', 'any character except a line break (any character with the s flag)'); i++; continue; }
    const ch = String.fromCodePoint(src.codePointAt(i)!);
    lit += ch;
    i += ch.length;
  }
  flush();
  return out;
}
