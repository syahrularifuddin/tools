import { describe, expect, it } from 'vitest';
import { BigNum, codeFrame, forYaml, lineCol, parseJson, sortKeysDeep, stats, stringify, toNumber, toTable, type Json } from './logic';
import { flatten } from '../json-flatten/logic';

const ok = (t: string) => { const r = parseJson(t); if (!r.ok) throw new Error(r.error.message); return r.value; };
const err = (t: string) => { const r = parseJson(t); if (r.ok) throw new Error('expected an error'); return r.error; };
// Compare with the built-in parser on plain inputs (independent implementation).
const viaBuiltin = (t: string) => JSON.stringify(JSON.parse(t), null, 2);

describe('parseJson + stringify', () => {
  it('round-trips like JSON.parse/JSON.stringify for ordinary documents', () => {
    for (const t of ['{"a":1,"b":[true,false,null],"c":{"d":"x\\ny"}}', '[]', '{}', '"\\u00e9\\ud83d\\ude00"', '-0.5e-3', '[1,[2,[3]]]', ' \n 42 \t']) {
      expect(stringify(ok(t), 2)).toBe(viaBuiltin(t));
    }
  });
  it('minifies', () => expect(stringify(ok('{ "a" : [ 1 , 2 ] ,\n "b" : { } }'), '')).toBe('{"a":[1,2],"b":{}}'));
  it('indents with tabs', () => expect(stringify(ok('{"a":[1]}'), '\t')).toBe('{\n\t"a": [\n\t\t1\n\t]\n}'));
  it('keeps key order, including integer-like keys', () => expect(stringify(ok('{"b":1,"2":2,"a":3,"1":4}'), '')).toBe('{"b":1,"2":2,"a":3,"1":4}'));
  it('keeps big integers and long decimals exactly', () => {
    expect(stringify(ok('{"id":12345678901234567890,"x":9007199254740993,"pi":3.14159265358979323846264}'), '')).toBe('{"id":12345678901234567890,"x":9007199254740993,"pi":3.14159265358979323846264}');
    expect(ok('9007199254740993')).toBeInstanceOf(BigNum);
    expect(ok('9007199254740991')).toBe(9007199254740991);
    expect(ok('1e400')).toBeInstanceOf(BigNum);
  });
  it('keeps short numbers as numbers', () => {
    expect(toNumber('0.1')).toBe(0.1);
    expect(toNumber('1e20')).toBe(1e20);
    expect(toNumber('123456789012345678')).toBeInstanceOf(BigNum);
  });
  it('handles Unicode and the BOM', () => {
    expect(ok('\ufeff{"kota":"Jakarta ☀","emoji":"😀"}')).toEqual(new Map([['kota', 'Jakarta ☀'], ['emoji', '😀']]));
  });
  it('treats __proto__ as an ordinary key', () => {
    const v = ok('{"__proto__":{"polluted":true}}') as Map<string, Json>;
    expect(v.get('__proto__')).toEqual(new Map([['polluted', true]]));
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('parses deep nesting up to the limit and rejects deeper', () => {
    const deep = '['.repeat(1500) + ']'.repeat(1500);
    expect(stringify(ok(deep), '')).toBe(deep);
    expect(err('['.repeat(5000)).message).toMatch(/Nesting deeper/);
  });
  it('warns about duplicate keys, last wins', () => {
    const r = parseJson('{"a":1,\n"a":2}');
    expect(r.ok && r.warnings[0]).toMatch(/Duplicate key "a" at line 2, column 1/);
    expect(r.ok && (r.value as Map<string, Json>).get('a')).toBe(2);
  });
});

describe('errors with line and column', () => {
  const cases: [string, RegExp, number, number][] = [
    ['{"a": 1,}', /Trailing comma before \}/, 1, 9],
    ['[1,2,]', /Trailing comma before \]/, 1, 6],
    ["{'a': 1}", /double quotes, not single/, 1, 2],
    ['{a: 1}', /Property names must be in double quotes/, 1, 2],
    ['{"a" 1}', /Expected ':' after property name "a"/, 1, 6],
    ['{\n  "a": 1\n  "b": 2\n}', /Expected ',' between properties/, 3, 3],
    ['[1 2]', /Expected ',' or '\]'/, 1, 4],
    ['{"a": NaN}', /NaN is not valid JSON/, 1, 7],
    ['{"a": undefined}', /undefined is not valid JSON/, 1, 7],
    ['{"a": True}', /use true/, 1, 7],
    ['[01]', /Leading zeros/, 1, 2],
    ['[1.]', /digits after the decimal point/, 1, 4],
    ['[.5]', /digit before the decimal point/, 1, 2],
    ['[+1]', /can't start with '\+'/, 1, 2],
    ['"abc', /Unterminated string/, 1, 1],
    ['"a\nb"', /Line break inside a string/, 1, 3],
    ['"\\x"', /Bad escape \\x/, 1, 2],
    ['"\\u12"', /4 hex digits/, 1, 2],
    ['{"a":1} x', /after the end of the JSON value/, 1, 9],
    ['// c\n{}', /Comments are not allowed/, 1, 1],
    ['', /empty/, 1, 1],
    ['   ', /empty/, 1, 4],
    ['{"a":', /Unexpected end of input/, 1, 6],
    ['[1,,2]', /Empty array element/, 1, 4],
    ['{"a":1}\u00a0', /U\+00A0/, 1, 8],
  ];
  for (const [text, msg, line, col] of cases) {
    it(JSON.stringify(text), () => {
      const e = err(text);
      expect(e.message).toMatch(msg);
      expect([e.line, e.col]).toEqual([line, col]);
    });
  }
  it('line and column helpers', () => {
    expect(lineCol('ab\ncd\nef', 7)).toEqual({ line: 3, col: 2 });
    expect(codeFrame('ab\n  xyz', 2, 4)).toBe('  xyz\n   ^');
  });
});

describe('helpers', () => {
  it('sorts keys recursively, arrays keep order', () => {
    expect(stringify(sortKeysDeep(ok('{"b":{"z":1,"a":2},"a":[{"d":1,"c":2}],"B":0}')), '')).toBe('{"B":0,"a":[{"c":2,"d":1}],"b":{"a":2,"z":1}}');
  });
  it('counts stats', () => {
    expect(stats(ok('{"a":[1,"x",null,true,{"b":12345678901234567890}]}'))).toEqual({ objects: 2, arrays: 1, strings: 1, numbers: 2, booleans: 1, nulls: 1, keys: 2, depth: 3, bigNumbers: 1 });
  });
  it('builds a CSV table with dot paths and a union of columns', () => {
    const t = toTable(ok('[{"id":1,"o":{"c":"x"}},{"id":2,"extra":true}]'), (v) => flatten(v, 'dot'));
    expect(t).toEqual({ columns: ['id', 'o.c', 'extra'], rows: [['1', 'x', ''], ['2', '', 'true']] });
    expect(toTable(ok('[1,"a"]'), (v) => flatten(v, 'dot'))).toEqual({ columns: ['value'], rows: [['1'], ['a']] });
    expect(toTable(ok('[]'), (v) => flatten(v, 'dot'))).toHaveProperty('error');
  });
  it('prepares values for YAML', () => {
    expect(forYaml(ok('{"n":12345678901234567890,"a":[1]}'))).toEqual(new Map<string, unknown>([['n', 12345678901234567890n], ['a', [1]]]));
  });
});
