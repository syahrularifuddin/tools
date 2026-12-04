import { describe, expect, it } from 'vitest';
import { splitValues, inClause, literals, type InOpts } from './logic';

const o: InOpts = { column: '', quote: 'auto', dedupe: true, not: false, chunk: 0, multiline: false, dialect: 'postgres' };

describe('splitValues', () => {
  it('one per line (CRLF too), trimmed, blanks dropped', () => {
    expect(splitValues(' a \r\nb\n\n c,d \n')).toEqual(['a', 'b', 'c,d']);
  });
  it('single line splits on commas, semicolons, tabs', () => {
    expect(splitValues('1, 2;3\t4')).toEqual(['1', '2', '3', '4']);
    expect(splitValues('')).toEqual([]);
    expect(splitValues('  ,  , ')).toEqual([]);
  });
  it('removes one pair of surrounding quotes', () => {
    expect(splitValues(`'a'\n"b"\n'it''s'\n"x'`)).toEqual(['a', 'b', "it's", `"x'`]);
  });
});

describe('literals', () => {
  it('auto quotes only when any value is not a number', () => {
    expect(literals(['1', '-2.5', '1e3'], 'auto')).toEqual(['1', '-2.5', '1e3']);
    expect(literals(['1', '007'], 'auto')).toEqual(["'1'", "'007'"]);
    expect(literals(["O'Neil"], 'auto')).toEqual(["'O''Neil'"]);
    expect(literals(['1'], 'always')).toEqual(["'1'"]);
    expect(literals(['abc'], 'never')).toEqual(['abc']);
  });
});

describe('inClause', () => {
  it('known outputs', () => {
    expect(inClause(splitValues('1\n2\n2\n3'), o)).toEqual({ sql: 'IN (1, 2, 3)', count: 3, removed: 1 });
    expect(inClause(['a', 'b'], { ...o, column: 'status', not: true }).sql).toBe("status NOT IN ('a', 'b')");
    expect(inClause(['1', '2'], { ...o, multiline: true }).sql).toBe('IN (\n  1,\n  2\n)');
    expect(inClause(['1', '1'], { ...o, dedupe: false })).toMatchObject({ sql: 'IN (1, 1)', removed: 0 });
  });
  it('chunks long lists with OR (AND for NOT IN)', () => {
    const v = ['1', '2', '3', '4', '5'];
    expect(inClause(v, { ...o, column: 'id', chunk: 2 }).sql).toBe('(id IN (1, 2)\n  OR id IN (3, 4)\n  OR id IN (5))');
    expect(inClause(v, { ...o, column: 'id', chunk: 2, not: true }).sql).toBe('(id NOT IN (1, 2)\n  AND id NOT IN (3, 4)\n  AND id NOT IN (5))');
    expect(inClause(v, { ...o, chunk: 2 }).sql).toBe('IN (1, 2, 3, 4, 5)'); // no column: one list
    expect(inClause(v, { ...o, column: 'id', chunk: 5 }).sql).toBe('id IN (1, 2, 3, 4, 5)');
  });
  it('MySQL doubles backslashes so a trailing \\ cannot end the string', () => {
    expect(inClause(['a\\', ') OR 1=1 -- '], { ...o, dialect: 'mysql' }).sql).toBe("IN ('a\\\\', ') OR 1=1 -- ')");
    expect(literals(['a\\'], 'auto', 'postgres')).toEqual(["'a\\'"]);
  });
  it('empty input', () => {
    expect(inClause([], o)).toEqual({ sql: 'IN ()', count: 0, removed: 0 });
  });
});
