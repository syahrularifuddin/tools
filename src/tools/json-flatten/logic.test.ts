import { describe, expect, it } from 'vitest';
import { parseJson, stringify } from '../json-studio/logic';
import { flatten, splitPath, unflatten } from './logic';

const j = (t: string) => { const r = parseJson(t); if (!r.ok) throw new Error(r.error.message); return r.value; };
const flat = (t: string, style: 'dot' | 'bracket' = 'bracket') => stringify(flatten(j(t), style), '');
const unflat = (t: string, numeric = true) => { const r = unflatten(j(t), numeric); return 'error' in r ? r.error : stringify(r.value, ''); };

describe('flatten', () => {
  it('uses dot paths for keys and brackets for indexes', () => {
    expect(flat('{"a":{"b":1,"c":[10,{"d":true}]},"e":null}')).toBe('{"a.b":1,"a.c[0]":10,"a.c[1].d":true,"e":null}');
  });
  it('dot style writes indexes as segments', () => {
    expect(flat('{"a":{"c":[10,{"d":true}]}}', 'dot')).toBe('{"a.c.0":10,"a.c.1.d":true}');
  });
  it('quotes keys that are not plain identifiers', () => {
    expect(flat('{"a.b":1,"x y":{"0":2},"":3,"é":4}')).toBe('{"[\\"a.b\\"]":1,"[\\"x y\\"][\\"0\\"]":2,"[\\"\\"]":3,"[\\"é\\"]":4}');
  });
  it('keeps empty containers and handles top-level arrays and scalars', () => {
    expect(flat('{"a":{},"b":[]}')).toBe('{"a":{},"b":[]}');
    expect(flat('[1,[2]]')).toBe('{"[0]":1,"[1][0]":2}');
    expect(flat('5')).toBe('{"":5}');
  });
});

describe('unflatten', () => {
  it('reverses flatten in both styles (round trip)', () => {
    const src = '{"a":{"b":1,"c":[10,{"d":true}],"x.y":{"0":"zero"}},"e":[],"f":{}}';
    for (const style of ['dot', 'bracket'] as const) expect(unflat(stringify(flatten(j(src), style), ''))).toBe(src);
    expect(unflat(flat('[1,[2]]'))).toBe('[1,[2]]');
    expect(unflat('{"":5}')).toBe('5');
  });
  it('builds arrays from numeric segments, or objects when that is off', () => {
    expect(unflat('{"a.0":"x","a.1":"y"}')).toBe('{"a":["x","y"]}');
    expect(unflat('{"a.0":"x"}', false)).toBe('{"a":{"0":"x"}}');
    expect(unflat('{"a[2]":"x"}')).toBe('{"a":[null,null,"x"]}');
    expect(unflat('{"a[\'q.r\']":1}')).toBe('{"a":{"q.r":1}}');
  });
  it('reports conflicts and bad paths', () => {
    expect(unflat('{"a":1,"a.b":2}')).toMatch(/already holds a value/);
    expect(unflat('{"a.b":1,"a":2}')).toMatch(/conflicts/);
    expect(unflat('{"a[0]":1,"a.b":2}')).toMatch(/is an array/);
    expect(unflat('{"a..b":1}')).toMatch(/Empty segment/);
    expect(unflat('{"a[x]":1}')).toMatch(/Expected \[number\]/);
    expect(unflat('{"a[\\"b]":1}')).toMatch(/Unclosed/);
    expect(unflat('{"a[9999999]":1}')).toMatch(/too large/);
    expect(unflat('[1]')).toMatch(/flat JSON object/);
  });
  it('splits paths', () => {
    expect(splitPath('a.b[0]["c.d"][\'e\']')).toEqual(['a', 'b', 0, 'c.d', 'e']);
    expect(splitPath('a.10', false)).toEqual(['a', '10']);
  });
  it('keeps big numbers and Unicode values', () => {
    expect(unflat('{"ä.ö":12345678901234567890}')).toBe('{"ä":{"ö":12345678901234567890}}');
  });
});

