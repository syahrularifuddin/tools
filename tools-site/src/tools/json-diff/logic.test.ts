import { describe, expect, it } from 'vitest';
import { parseJson, stringify } from '../json-studio/logic';
import { diffJson } from './logic';

const j = (t: string) => { const r = parseJson(t); if (!r.ok) throw new Error(r.error.message); return r.value; };
const d = (a: string, b: string) => diffJson(j(a), j(b)).map((c) => `${c.kind} ${c.path}${c.from !== undefined ? ' ' + stringify(c.from, '') : ''}${c.to !== undefined ? ' → ' + stringify(c.to, '') : ''}`);

describe('diffJson', () => {
  it('ignores key order', () => expect(d('{"a":1,"b":{"c":2,"d":3}}', '{"b":{"d":3,"c":2},"a":1}')).toEqual([]));
  it('reports added, removed and changed paths', () => {
    expect(d('{"a":1,"b":{"c":2},"x y":true}', '{"a":2,"b":{"c":2,"n":null}}')).toEqual([
      'changed $.a 1 → 2', 'added $.b.n → null', 'removed $["x y"] true',
    ]);
  });
  it('compares arrays by position', () => {
    expect(d('[1,2,3]', '[1,5]')).toEqual(['changed $[1] 2 → 5', 'removed $[2] 3']);
    expect(d('{"t":[]}', '{"t":[{"k":1}]}')).toEqual(['added $.t[0] → {"k":1}']);
  });
  it('treats type changes as changes', () => {
    expect(d('{"a":1}', '{"a":"1"}')).toEqual(['changed $.a 1 → "1"']);
    expect(d('{"a":{}}', '{"a":[]}')).toEqual(['changed $.a {} → []']);
    expect(d('{"a":null}', '{"a":false}')).toEqual(['changed $.a null → false']);
  });
  it('compares big numbers exactly and equal numbers written differently as equal', () => {
    expect(d('[12345678901234567890]', '[12345678901234567891]')).toEqual(['changed $[0] 12345678901234567890 → 12345678901234567891']);
    expect(d('[1.0, 1e2]', '[1, 100]')).toEqual([]);
  });
  it('handles scalars, Unicode and deep nesting', () => {
    expect(d('"é"', '"e"')).toEqual(['changed $ "é" → "e"']);
    const deep = (v: number) => '['.repeat(500) + v + ']'.repeat(500);
    expect(d(deep(1), deep(2))[0]).toMatch(/^changed \$(\[0\]){500} 1 → 2$/);
  });
});
