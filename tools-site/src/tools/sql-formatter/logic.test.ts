import { describe, expect, it } from 'vitest';
import * as lib from 'sql-formatter';
import { dialects, formatSql, minifySql, sqlProblem } from './logic';

const fmt = (t: string, o: Partial<{ language: string; keywordCase: string; indent: string }> = {}) => {
  const r = formatSql(lib, t, { language: 'sql', keywordCase: 'upper', indent: '2', ...o });
  if ('problem' in r) throw new Error(r.problem.message);
  return r.text;
};
const mini = (t: string, keep = false) => { const r = minifySql(t, keep); if ('problem' in r) throw new Error(r.problem.message); return r.text; };

describe('formatSql', () => {
  it('formats a query (known answer)', () => {
    expect(fmt("select id, name from users where active = 1 and city in ('Jakarta','Bandung') order by name;")).toBe(
      "SELECT\n  id,\n  name\nFROM\n  users\nWHERE\n  active = 1\n  AND city IN ('Jakarta', 'Bandung')\nORDER BY\n  name;\n");
  });
  it('applies keyword case and indent', () => {
    expect(fmt('SELECT a FROM t', { keywordCase: 'lower', indent: '4' })).toBe('select\n    a\nfrom\n    t\n');
    expect(fmt('select a from t', { indent: 'tab' })).toBe('SELECT\n\ta\nFROM\n\tt\n');
  });
  it('accepts every listed dialect', () => {
    for (const d of dialects) expect(fmt('select 1', { language: d.value })).toMatch(/SELECT/);
  });
  it('reports parse errors with a position', () => {
    const r = formatSql(lib, 'select (a from b', { language: 'postgresql', keywordCase: 'upper', indent: '2' });
    expect('problem' in r && r.problem).toMatchObject({ line: 1, col: 17 });
    expect('problem' in r && r.problem.message).toMatch(/^Could not parse this SQL/);
    expect(sqlProblem('', new Error('weird'))).toEqual({ message: 'Could not parse this SQL (weird). Check the dialect, or a missing bracket or quote.' });
  });
});

describe('minifySql', () => {
  it('collapses whitespace and removes comments, keeping strings exact', () => {
    expect(mini("SELECT  id,\n  name -- the name\nFROM users /* table */\nWHERE city IN ( 'Jakarta  Pusat' , 'Bandung' ) ;")).toBe("SELECT id,name FROM users WHERE city IN ('Jakarta  Pusat','Bandung');");
  });
  it('keeps operators apart so nothing turns into a comment', () => {
    expect(mini('select 1 - -1, a / *b')).toBe('select 1 - -1,a / *b');
    expect(mini('select 1--c\n+2')).toBe('select 1 +2');
  });
  it('keeps quoted identifiers, escapes, dollar quotes and hints', () => {
    expect(mini('select "first  name", `x  y`, \'it\'\'s\' from t')).toBe('select "first  name",`x  y`,\'it\'\'s\' from t');
    expect(mini("select 'it\\'s  ok'")).toBe("select 'it\\'s  ok'");
    expect(mini("select 'C:\\'  ,  1")).toBe("select 'C:\\',1");
    expect(mini('create function f() as $body$ select  1; -- x\n $body$ ;')).toBe('create function f() as $body$ select  1; -- x\n $body$;');
    expect(mini('select /*+ INDEX(t i) */  a from t /*! STRAIGHT_JOIN */')).toBe('select /*+ INDEX(t i) */ a from t /*! STRAIGHT_JOIN */');
    expect(mini('select $1,  $2')).toBe('select $1,$2');
  });
  it('can keep comments as block comments', () => {
    expect(mini('select 1 -- note */ here\nfrom t', true)).toBe('select 1 /* note * / here */ from t');
  });
  it('handles Unicode and empty input', () => {
    expect(mini("select  'kopi ☕'  as  minuman")).toBe("select 'kopi ☕' as minuman");
    expect(mini('  \n ')).toBe('');
  });
  it('reports unclosed strings and comments', () => {
    expect(minifySql("select 'abc", false)).toMatchObject({ problem: { message: 'Unclosed string', line: 1, col: 8 } });
    expect(minifySql('select 1\n/* x', false)).toMatchObject({ problem: { message: 'Unclosed /* comment', line: 2, col: 1 } });
  });
});
