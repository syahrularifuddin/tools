import { describe, expect, it } from 'vitest';
import {
  parseDelimited, detectDelimiter, detectQuote, toTable, uniqueHeaders, jsonToTable, InputError,
  cellType, columnType, profile, splitColumn, mergeColumns, shape, finish, duplicateGroups, missingStats,
  sortRows, filterRows, validateCsv, writeDelimited, writeJson, load,
} from './logic';

const SAMPLE = 'name,city,age,score\nAna,Jakarta,31,88.5\nBudi,Bandung,27,\nCitra,Surabaya,45,92\nAna,Jakarta,31,88.5\nDewi,"Yogyakarta, DIY",38,75\n';

describe('parseDelimited (RFC 4180)', () => {
  it('quoted fields with commas, newlines and doubled quotes', () => {
    const p = parseDelimited('a,b,c\n"x, y","line1\nline2","say ""hi"""\n');
    expect(p.rows).toEqual([['a', 'b', 'c'], ['x, y', 'line1\nline2', 'say "hi"']]);
    expect(p.issues).toEqual([]);
    expect(p.lines).toEqual([1, 2]);
  });
  it('BOM, CRLF, CR and a missing final newline', () => {
    expect(parseDelimited('﻿a,b\r\n1,2\r\n').rows).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseDelimited('a,b\r1,2').rows).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseDelimited('a,b\n1,2').rows).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('empty input, blank lines and empty trailing fields', () => {
    expect(parseDelimited('').rows).toEqual([]);
    expect(parseDelimited('\n\n').rows).toEqual([]);
    expect(parseDelimited('a,b\n\n1,\n').rows).toEqual([['a', 'b'], ['1', '']]);
    expect(parseDelimited('a,').rows).toEqual([['a', '']]);
    expect(parseDelimited(',,').rows).toEqual([['', '', '']]);
    expect(parseDelimited('"",x').rows).toEqual([['', 'x']]);
    expect(parseDelimited('a\n""\nb').rows).toEqual([['a'], [''], ['b']]); // a quoted empty field is a row
    expect(parseDelimited('a\n""').rows).toEqual([['a'], ['']]);
  });
  it('line numbers count line breaks inside quotes', () => {
    const p = parseDelimited('h\n"a\nb"\nc\n');
    expect(p.lines).toEqual([1, 2, 4]);
  });
  it('reports unclosed quotes, stray quotes and text after a quote with line and column', () => {
    const p = parseDelimited('a,b\n1,"open\n2,3\n');
    expect(p.issues[0]).toMatchObject({ line: 2, row: 2, col: 2 });
    expect(p.issues[0].message).toMatch(/never closed/);
    expect(p.rows[1]).toEqual(['1', 'open\n2,3\n']);
    const q = parseDelimited('a,b\nx,5"in\n"q"z,1\n');
    expect(q.issues.map((i) => [i.line, i.col, i.message])).toEqual([
      [2, 2, 'Quote character inside an unquoted field'],
      [3, 1, 'Text after a closing quote'],
    ]);
    expect(q.rows[2]).toEqual(['qz', '1']);
  });
  it('other delimiters and single quotes', () => {
    expect(parseDelimited('a;b\n"1;2";3', ';').rows).toEqual([['a', 'b'], ['1;2', '3']]);
    expect(parseDelimited('a\tb\n1\t2', '\t').rows).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseDelimited("a,b\n'x,y',2", ',', "'").rows).toEqual([['a', 'b'], ['x,y', '2']]);
  });
  it('reports progress on big input', () => {
    const big = 'a,b\n' + '1234567890,abcdefghij\n'.repeat(120_000);
    const seen: number[] = [];
    const p = parseDelimited(big, ',', '"', (f) => seen.push(f));
    expect(p.rows.length).toBe(120_001);
    expect(seen.length).toBeGreaterThan(1);
    expect(seen.every((f) => f > 0 && f <= 1)).toBe(true);
  });
});

describe('detection', () => {
  it('delimiter', () => {
    expect(detectDelimiter(SAMPLE)).toBe(',');
    expect(detectDelimiter('a;b;c\n1,5;2;3\n4;5;6')).toBe(';');
    expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
    expect(detectDelimiter('a|b|c\n1|2|3')).toBe('|');
    expect(detectDelimiter('"x, y";1\n"z, w";2')).toBe(';');
    expect(detectDelimiter('just one column\nvalue')).toBe(',');
  });
  it('quote', () => {
    expect(detectQuote(SAMPLE)).toBe('"');
    expect(detectQuote("a,b\n'x,y',2")).toBe("'");
    expect(detectQuote("name\nO'Brien")).toBe('"');
  });
});

describe('table', () => {
  it('pads ragged rows and names extra columns', () => {
    const t = toTable(parseDelimited('a,b\n1\n1,2,3'), true);
    expect(t.headers).toEqual(['a', 'b', 'column_3']);
    expect(t.rows).toEqual([['1', '', ''], ['1', '2', '3']]);
  });
  it('without a header row', () => {
    expect(toTable(parseDelimited('1,2\n3,4'), false)).toEqual({ headers: ['column_1', 'column_2'], rows: [['1', '2'], ['3', '4']] });
  });
  it('unique headers', () => {
    expect(uniqueHeaders(['id', '', 'id', ' name ', 'id'])).toEqual(['id', 'column_2', 'id_2', 'name', 'id_3']);
  });
});

describe('JSON input', () => {
  it('array of objects, flattened, union of keys', () => {
    const t = jsonToTable('[{"a":1,"b":{"c":true}},{"a":null,"d":[1,2]}]');
    expect(t.headers).toEqual(['a', 'b.c', 'd']);
    expect(t.rows).toEqual([['1', 'true', ''], ['', '', '[1,2]']]);
  });
  it('finds the first array of objects inside an object', () => {
    const t = jsonToTable('{"name":"x","owner":{"city":"Jakarta"},"items":[{"id":1,"price":9.5},{"id":2,"price":12}]}');
    expect(t.path).toBe('items');
    expect(t.headers).toEqual(['id', 'price']);
    expect(t.rows).toEqual([['1', '9.5'], ['2', '12']]);
    expect(jsonToTable('{"a":{"b":[{"x":1}]}}').path).toBe('a.b');
    expect(jsonToTable('{"a":1}')).toMatchObject({ headers: ['a'], rows: [['1']], path: '' });
  });
  it('big numbers keep every digit', () => {
    expect(jsonToTable('[{"id":12345678901234567890,"n":[1.10000000000000000001]}]').rows).toEqual([['12345678901234567890', '[1.10000000000000000001]']]);
  });
  it('primitives become a value column', () => {
    expect(jsonToTable('[1,"two"]')).toMatchObject({ headers: ['value'], rows: [['1'], ['two']] });
  });
  it('precise errors', () => {
    expect(() => jsonToTable('[{"a":1},\n{"a":2,}]')).toThrow(InputError);
    expect(() => jsonToTable('[{"a":1},\n{"a":2,}]')).toThrow(/line 2/);
    expect(() => jsonToTable('')).toThrow(/Invalid JSON/);
  });
});

describe('types and profile', () => {
  it('cell types', () => {
    expect(['', '42', '-7', '3.14', '.5', '1e3', '007', '1,5', 'true', 'No', '2024-02-29', '2024-02-29T10:00:00Z', 'x', '-']
      .map(cellType)).toEqual(['empty', 'integer', 'integer', 'number', 'number', 'number', 'text', 'text', 'boolean', 'boolean', 'date', 'datetime', 'text', 'text']);
  });
  it('column type widening', () => {
    expect(columnType(['1', '2.5', ''])).toBe('number');
    expect(columnType(['2024-01-01', '2024-01-01 10:00'])).toBe('datetime');
    expect(columnType(['1', 'x'])).toBe('text');
    expect(columnType(['', ''])).toBe('empty');
  });
  it('profile of the sample (known answers)', () => {
    const p = profile(toTable(parseDelimited(SAMPLE), true));
    const age = p.find((c) => c.name === 'age')!;
    expect(age).toMatchObject({ type: 'integer', filled: 5, missing: 0, unique: 4, min: '27', max: '45', sum: 172 });
    expect(age.mean).toBeCloseTo(34.4, 12);
    const score = p.find((c) => c.name === 'score')!;
    expect(score).toMatchObject({ type: 'number', filled: 4, missing: 1, sum: 344 });
    expect(score.mean).toBe(86);
    expect(p[0].top).toEqual([{ value: 'Ana', count: 2 }]);
  });
  it('float sums do not drift', () => {
    const t = { headers: ['x'], rows: Array.from({ length: 10 }, () => ['0.1']) };
    expect(profile(t)[0].sum).toBe(1);
  });
});

describe('operations', () => {
  const t = toTable(parseDelimited(SAMPLE), true);
  it('split a column', () => {
    const s = splitColumn(t, 'city', ',', false);
    expect(s.headers).toEqual(['name', 'city_1', 'city_2', 'age', 'score']);
    expect(s.rows[4]).toEqual(['Dewi', 'Yogyakarta', 'DIY', '38', '75']);
    expect(s.rows[0]).toEqual(['Ana', 'Jakarta', '', '31', '88.5']);
    expect(splitColumn(t, 'city', ',', true).headers).toEqual(['name', 'city', 'city_1', 'city_2', 'age', 'score']);
    expect(splitColumn(t, 'nope', ',', true)).toBe(t);
  });
  it('merge columns, skipping blanks', () => {
    const m = mergeColumns(t, ['name', 'city'], ' ', 'who', false);
    expect(m.headers).toEqual(['who', 'age', 'score']);
    expect(m.rows[0]).toEqual(['Ana Jakarta', '31', '88.5']);
    const k = mergeColumns(t, ['age', 'score'], '/', 'as', true);
    expect(k.headers).toEqual(['name', 'city', 'as', 'age', 'score']);
    expect(k.rows[1][2]).toBe('27');
  });
  it('trim', () => {
    expect(shape({ headers: ['a'], rows: [['  x ']] }, { trim: true }).rows).toEqual([['x']]);
  });
  it('duplicates and missing', () => {
    expect(duplicateGroups(t)).toEqual([{ rows: [1, 4], sample: ['Ana', 'Jakarta', '31', '88.5'] }]);
    expect(duplicateGroups(t, ['city']).length).toBe(1);
    expect(missingStats(t)).toEqual({ perColumn: [0, 0, 0, 1], rowsWithBlanks: 1, cells: 1 });
  });
  it('finish: dedupe, drop, fill, filter, sort', () => {
    const base = { dropEmptyRows: true, dropIncomplete: false, dropEmptyCols: false };
    const d = finish(t, { ...base, dedupe: [] });
    expect(d.duplicates).toBe(1);
    expect(d.table.rows.length).toBe(4);
    expect(finish(t, { ...base, dropIncomplete: true }).incomplete).toBe(1);
    expect(finish(t, { ...base, fill: '0' }).table.rows[1]).toEqual(['Budi', 'Bandung', '27', '0']);
    const e = finish({ headers: ['a', 'b'], rows: [['1', ''], ['', ' ']] }, { ...base, dropEmptyCols: true });
    expect(e).toMatchObject({ emptyRows: 1, droppedCols: ['b'], table: { headers: ['a'], rows: [['1']] } });
    const f = finish(t, { ...base, filter: { col: 'city', op: 'equals', value: 'jakarta' } });
    expect(f.filtered).toBe(3);
    const s = finish(t, { ...base, sort: { col: 'age', dir: 'desc' } });
    expect(s.table.rows.map((r) => r[2])).toEqual(['45', '38', '31', '31', '27']);
  });
  it('sort: numbers numerically, blanks last, text naturally', () => {
    expect(sortRows(t, 'score', 'asc').rows.map((r) => r[3])).toEqual(['75', '88.5', '88.5', '92', '']);
    expect(sortRows({ headers: ['f'], rows: [['file10'], ['file2'], ['File1']] }, 'f', 'asc').rows.flat()).toEqual(['File1', 'file2', 'file10']);
  });
  it('filter operators', () => {
    expect(filterRows(t, 'age', 'gt', '31').rows.length).toBe(2);
    expect(filterRows(t, 'age', 'lt', '31').rows.length).toBe(1);
    expect(filterRows(t, 'score', 'empty', '').rows.length).toBe(1);
    expect(filterRows(t, 'name', 'contains', '').rows.length).toBe(5);
    expect(filterRows(t, 'city', 'not-contains', 'a').rows.map((r) => r[0])).toEqual([]);
    expect(filterRows(t, 'name', 'starts', 'c').rows.map((r) => r[0])).toEqual(['Citra']);
  });
});

describe('validation', () => {
  it('a clean file has no issues', () => {
    expect(validateCsv(parseDelimited(SAMPLE), true)).toEqual([]);
  });
  it('ragged rows, header problems, parse problems and odd numbers, sorted by line', () => {
    const text = 'id,id,\n1,2,3\n2,3\n3,4,5\n4,x,6\n5,6,7\n6,7,8\n7,"8';
    const issues = validateCsv(parseDelimited(text), true);
    expect(issues.map((i) => `${i.line}:${i.col ?? ''}`)).toEqual(['1:2', '1:3', '3:', '5:2', '8:', '8:2']);
    expect(issues[2].message).toBe('Expected 3 fields, found 2');
    expect(issues[3].message).toMatch(/"id" holds numbers, but this cell is "x"/);
    expect(issues[5].message).toMatch(/never closed/);
  });
});

describe('writers', () => {
  const t = { headers: ['a', 'b c'], rows: [['1', 'x,y'], ['say "hi"', 'line\nbreak'], ['', ' pad']] };
  it('CSV quotes only when needed (RFC 4180)', () => {
    expect(writeDelimited(t, { delimiter: ',' })).toBe('a,b c\n1,"x,y"\n"say ""hi""","line\nbreak"\n," pad"\n');
  });
  it('TSV, quote all, CRLF, no header', () => {
    expect(writeDelimited(t, { delimiter: '\t' }).split('\n')[1]).toBe('1\tx,y');
    expect(writeDelimited({ headers: ['a'], rows: [['1']] }, { delimiter: ';', quoteAll: true, eol: '\r\n', header: false })).toBe('"1"\r\n');
    expect(writeDelimited({ headers: [], rows: [] }, { delimiter: ',', header: false })).toBe('');
  });
  it('round-trips through the parser', () => {
    const csv = writeDelimited(t, { delimiter: ',' });
    expect(toTable(parseDelimited(csv), true)).toEqual(t);
  });
  it('JSON objects with types, arrays without', () => {
    const tt = { headers: ['n', 'ok', 's'], rows: [['1.5', 'yes', '007'], ['', 'no', 'x']] };
    expect(JSON.parse(writeJson(tt, { shape: 'objects', types: true, indent: 2 }))).toEqual([{ n: 1.5, ok: true, s: '007' }, { n: null, ok: false, s: 'x' }]);
    expect(writeJson(tt, { shape: 'arrays', types: false, indent: 0 })).toBe('[["n","ok","s"],["1.5","yes","007"],["","no","x"]]');
  });
  it('typed JSON keeps numbers a double would round as text', () => {
    const big = toTable(parseDelimited('id,n\n12345678901234567890,9007199254740991'), true);
    expect(writeJson(big, { shape: 'objects', types: true, indent: 0 })).toBe('[{"id":"12345678901234567890","n":9007199254740991}]');
  });
});

describe('load', () => {
  const o = { source: 'auto' as const, delimiter: 'auto', quote: 'auto', header: true };
  it('auto-detects CSV and JSON', () => {
    expect(load(SAMPLE, o)).toMatchObject({ kind: 'csv', delimiter: ',', table: { headers: ['name', 'city', 'age', 'score'] } });
    expect(load('[{"a":1}]', o)).toMatchObject({ kind: 'json', table: { headers: ['a'], rows: [['1']] } });
    expect(load('[not json', o).kind).toBe('csv');
  });
  it('JSON source reports a precise error', () => {
    expect(() => load('{"a":', { ...o, source: 'json' })).toThrow(InputError);
  });
});
