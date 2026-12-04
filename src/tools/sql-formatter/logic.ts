// SQL formatting (via the sql-formatter library, passed in) and a small, safe minifier.
import type * as SqlLib from 'sql-formatter';
import { problemAt, type Problem } from '../json-studio/logic';

export type SqlFormatter = typeof SqlLib;

export { dialects } from './dialects';

export interface SqlOptions { language: string; keywordCase: string; indent: string }

/** Turn the library's long parse error into one line plus a position. */
export function sqlProblem(text: string, err: unknown): Problem {
  const first = (err instanceof Error ? err.message : String(err)).split('\n')[0];
  const m = /at line (\d+) column (\d+)/.exec(first);
  const msg = first.replace(/\s*at line \d+ column \d+\.?/, '').replace(/^Parse error:?\s*/, '').replace(/«EOF»/, 'end of input') || 'Could not parse this SQL.';
  return problemAt(text, `Could not parse this SQL (${msg}). Check the dialect, or a missing bracket or quote.`, m ? Number(m[1]) : undefined, m ? Number(m[2]) : undefined);
}

export function formatSql(lib: SqlFormatter, text: string, o: SqlOptions): { text: string } | { problem: Problem } {
  try {
    return {
      text: lib.format(text, {
        language: o.language as SqlLib.SqlLanguage,
        keywordCase: o.keywordCase as 'upper' | 'lower' | 'preserve',
        tabWidth: o.indent === 'tab' ? 2 : Number(o.indent),
        useTabs: o.indent === 'tab',
        linesBetweenQueries: 1,
      }) + '\n',
    };
  } catch (e) {
    return { problem: sqlProblem(text, e) };
  }
}

type Tok = { t: 'ws' | 'comment' | 'keep' | 'code'; v: string };

/** Split SQL into whitespace, comments, quoted text and other code. Quoted text is never changed. */
export function tokenizeSql(sql: string, backslash = false): Tok[] | Problem {
  const toks: Tok[] = [];
  let i = 0;
  const unclosed = (what: string, at: number): Problem => {
    const lines = sql.slice(0, at).split('\n');
    return problemAt(sql, `Unclosed ${what}`, lines.length, lines[lines.length - 1].length + 1);
  };
  while (i < sql.length) {
    const c = sql[i];
    const start = i;
    if (/\s/.test(c)) { while (i < sql.length && /\s/.test(sql[i])) i++; toks.push({ t: 'ws', v: sql.slice(start, i) }); }
    else if (c === '-' && sql[i + 1] === '-') { const e = sql.indexOf('\n', i); i = e === -1 ? sql.length : e; toks.push({ t: 'comment', v: sql.slice(start, i) }); }
    else if (c === '/' && sql[i + 1] === '*') {
      const e = sql.indexOf('*/', i + 2);
      if (e === -1) return unclosed('/* comment', start);
      i = e + 2;
      const v = sql.slice(start, i);
      // MySQL executable comments /*! … */ and optimizer hints /*+ … */ change behaviour: keep them.
      toks.push({ t: /^\/\*[!+]/.test(v) ? 'keep' : 'comment', v });
    } else if (c === "'" || c === '"' || c === '`') {
      i++;
      for (;;) {
        if (i >= sql.length) return unclosed(c === "'" ? 'string' : 'quoted identifier', start);
        if (backslash && sql[i] === '\\' && c === "'") { i += 2; continue; }
        if (sql[i] === c) { if (sql[i + 1] === c) { i += 2; continue; } i++; break; }
        i++;
      }
      toks.push({ t: 'keep', v: sql.slice(start, i) });
    } else if (c === '$' && /^\$[A-Za-z_]*\$/.test(sql.slice(i, i + 40)) && !/[\w$]/.test(sql[i - 1] ?? '')) {
      const tag = /^\$[A-Za-z_]*\$/.exec(sql.slice(i, i + 40))![0];
      const e = sql.indexOf(tag, i + tag.length);
      if (e === -1) return unclosed(`${tag} string`, start);
      i = e + tag.length;
      toks.push({ t: 'keep', v: sql.slice(start, i) });
    } else {
      i++;
      while (i < sql.length && !/[\s'"`]/.test(sql[i]) && !sql.startsWith('--', i) && !sql.startsWith('/*', i) && !(sql[i] === '$' && !/[\w$]/.test(sql[i - 1]))) i++;
      toks.push({ t: 'code', v: sql.slice(start, i) });
    }
  }
  return toks;
}

/** One line, comments removed, whitespace collapsed; spaces around operators are kept so nothing can merge into a comment. */
export function minifySql(sql: string, keepComments = false): { text: string } | { problem: Problem } {
  // Standard SQL doubles quotes inside strings; MySQL also allows \'. Try the standard reading first.
  let toks = tokenizeSql(sql);
  if (!Array.isArray(toks)) { const alt = tokenizeSql(sql, true); if (Array.isArray(alt)) toks = alt; else return { problem: toks }; }
  let out = '';
  let gap = false;
  for (const tk of toks) {
    if (tk.t === 'ws' || (tk.t === 'comment' && !keepComments)) { gap = true; continue; }
    const v = tk.t === 'comment' && tk.v.startsWith('--') ? `/*${tk.v.slice(2).replace(/\*\//g, '* /')} */` : tk.v;
    if (gap && out && !/[(,;]$/.test(out) && !/^[),;]/.test(v)) out += ' ';
    out += v;
    gap = false;
  }
  return { text: out };
}
