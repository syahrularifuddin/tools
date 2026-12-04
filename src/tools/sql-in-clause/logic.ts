// Build a SQL IN (...) list from pasted values.
import { quoteString, type Dialect } from '../csv-studio/dialect';

export interface InOpts {
  column: string;
  quote: 'auto' | 'always' | 'never';
  dedupe: boolean;
  not: boolean;
  /** Max values per IN list (Oracle allows 1,000); 0 = no limit. Needs a column name. */
  chunk: number;
  multiline: boolean;
  /** String escaping: MySQL also doubles backslashes. */
  dialect: Dialect;
}

const NUM = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;

/**
 * One value per line; a single line is split on commas, semicolons or tabs instead.
 * Values are trimmed, blanks dropped and one pair of surrounding quotes removed (doubled quotes inside undone).
 */
export function splitValues(text: string): string[] {
  const parts = /[\r\n]/.test(text.trim()) ? text.split(/\r\n|\r|\n/) : text.split(/[,;\t]/);
  return parts.map((v) => v.trim().replace(/^(['"`])(.*)\1$/s, (_, q: string, body: string) => body.replaceAll(q + q, q)).trim()).filter((v) => v !== '');
}

export function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}

export const isNumber = (v: string) => NUM.test(v);

export function literals(values: string[], quote: InOpts['quote'], dialect: Dialect = 'postgres'): string[] {
  const bare = quote === 'never' || (quote === 'auto' && values.every(isNumber));
  return values.map((v) => (bare ? v : quoteString(v, dialect)));
}

export function inClause(raw: string[], o: InOpts): { sql: string; count: number; removed: number } {
  const values = o.dedupe ? dedupe(raw) : raw;
  const lits = literals(values, o.quote, o.dialect);
  const col = o.column.trim();
  const op = o.not ? 'NOT IN' : 'IN';
  const list = (xs: string[]) => (o.multiline ? `(\n  ${xs.join(',\n  ')}\n)` : `(${xs.join(', ')})`);
  const size = o.chunk > 0 && col ? Math.floor(o.chunk) : lits.length || 1;
  const groups: string[][] = [];
  for (let i = 0; i < lits.length; i += size) groups.push(lits.slice(i, i + size));
  const one = (xs: string[]) => `${col ? `${col} ` : ''}${op} ${list(xs)}`;
  const sql = groups.length > 1 ? `(${groups.map(one).join(o.not ? '\n  AND ' : '\n  OR ')})` : one(groups[0] ?? []);
  return { sql, count: values.length, removed: raw.length - values.length };
}
