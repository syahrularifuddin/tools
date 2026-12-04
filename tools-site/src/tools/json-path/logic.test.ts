import { describe, expect, it } from 'vitest';
import { parseJson, stringify } from '../json-studio/logic';
import { queryJson } from './logic';

const DOC = `{
  "shop": {
    "products": [
      { "name": "Kopi", "price": 8, "tags": ["drink"], "stock": { "jkt": 3 } },
      { "name": "Teh", "price": 12.5, "tags": [] },
      { "name": "Roti", "price": 20, "sale": true, "tags": ["food", "bake"] },
      { "name": "Kue ☀", "price": 15, "id": 12345678901234567890 }
    ],
    "owner": { "name": "Ana", "price": 0 }
  },
  "first name": "Budi",
  "n": [0, 1, 2, 3, 4, 5]
}`;
const doc = (() => { const r = parseJson(DOC); if (!r.ok) throw new Error(r.error.message); return r.value; })();
const q = (path: string) => { const r = queryJson(doc, path); if ('error' in r) throw new Error(`${r.error} @${r.col}`); return r.nodes.map((n) => stringify(n.value, '')); };
const paths = (path: string) => { const r = queryJson(doc, path); if ('error' in r) throw new Error(r.error); return r.nodes.map((n) => n.path); };
const bad = (path: string) => { const r = queryJson(doc, path); if (!('error' in r)) throw new Error('expected an error'); return `${r.error} @${r.col}`; };

describe('selectors', () => {
  it('root, names, quoted names, indexes', () => {
    expect(q('$.shop.owner.name')).toEqual(['"Ana"']);
    expect(q("$['first name']")).toEqual(['"Budi"']);
    expect(q('$["shop"]["owner"]["price"]')).toEqual(['0']);
    expect(q('$.shop.products[0].name')).toEqual(['"Kopi"']);
    expect(q('$.shop.products[-1].name')).toEqual(['"Kue ☀"']);
    expect(q('$.shop.products[9]')).toEqual([]);
    expect(q('$')).toHaveLength(1);
  });
  it('wildcards and unions', () => {
    expect(q('$.shop.products[*].name')).toEqual(['"Kopi"', '"Teh"', '"Roti"', '"Kue ☀"']);
    expect(q('$.shop.owner.*')).toEqual(['"Ana"', '0']);
    expect(q('$.n[0,2,-1]')).toEqual(['0', '2', '5']);
    expect(q("$.shop.owner['name','price']")).toEqual(['"Ana"', '0']);
  });
  it('slices (RFC 9535 semantics)', () => {
    expect(q('$.n[1:3]')).toEqual(['1', '2']);
    expect(q('$.n[:2]')).toEqual(['0', '1']);
    expect(q('$.n[-2:]')).toEqual(['4', '5']);
    expect(q('$.n[::2]')).toEqual(['0', '2', '4']);
    expect(q('$.n[::-1]')).toEqual(['5', '4', '3', '2', '1', '0']);
    expect(q('$.n[4:1:-2]')).toEqual(['4', '2']);
    expect(q('$.n[::0]')).toEqual([]);
    expect(q('$.n[10:20]')).toEqual([]);
  });
  it('descendants', () => {
    expect(q('$..price')).toEqual(['8', '12.5', '20', '15', '0']);
    expect(q('$..tags[0]')).toEqual(['"drink"', '"food"']);
    expect(q('$.shop.owner..*')).toEqual(['"Ana"', '0']);
    expect(paths('$..jkt')).toEqual(['$.shop.products[0].stock.jkt']);
  });
  it('length of arrays and strings', () => {
    expect(q('$.n.length')).toEqual(['6']);
    expect(q('$.shop.products[3].name.length')).toEqual(['5']);
  });
  it('keeps big numbers exact', () => expect(q('$..id')).toEqual(['12345678901234567890']));
  it('writes normalised paths', () => expect(paths("$['first name']")).toEqual(['$["first name"]']));
});

describe('filters', () => {
  const names = (f: string) => q(`$.shop.products[${f}].name`);
  it('comparisons', () => {
    expect(names('?(@.price < 10)')).toEqual(['"Kopi"']);
    expect(names('?(@.price >= 15)')).toEqual(['"Roti"', '"Kue ☀"']);
    expect(names("?(@.name == 'Teh')")).toEqual(['"Teh"']);
    expect(names('?(@.name != "Teh")')).toHaveLength(3);
    expect(names('?@.price > 12.5')).toEqual(['"Roti"', '"Kue ☀"']);
    expect(names('?(@.id == 12345678901234567890)')).toEqual(['"Kue ☀"']);
    expect(names('?(@.id == 12345678901234567891)')).toEqual([]);
  });
  it('existence, logic, grouping, negation', () => {
    expect(names('?(@.sale)')).toEqual(['"Roti"']);
    expect(names('?(!@.sale && @.price > 10)')).toEqual(['"Teh"', '"Kue ☀"']);
    expect(names('?(@.price < 9 || (@.sale == true && @.price == 20))')).toEqual(['"Kopi"', '"Roti"']);
    expect(names('?(@.tags.length > 1)')).toEqual(['"Roti"']);
  });
  it('compares with the root and ignores unordered types', () => {
    expect(names('?(@.price > $.shop.owner.price && @.price < $.shop.products[2].price)')).toEqual(['"Kopi"', '"Teh"', '"Kue ☀"']);
    expect(names("?(@.price < 'z')")).toEqual([]);
    expect(names('?(@.missing == null)')).toEqual([]);
    expect(names('?(@.missing != 1)')).toHaveLength(4);
  });
});

describe('errors with a column', () => {
  it('reports what is wrong and where', () => {
    expect(bad('shop')).toBe('A JSONPath query starts with $ @1');
    expect(bad('$.shop[')).toMatch(/Expected an index.*query ended @8/);
    expect(bad('$.shop.products[?(@.price = 1)]')).toMatch(/Use ==/);
    expect(bad('$.a[?(@.b =~ /x/)]')).toMatch(/not supported/);
    expect(bad("$['a")).toMatch(/Unclosed string/);
    expect(bad('$.a b')).toMatch(/Unexpected "b"/);
    expect(bad('$.')).toMatch(/Expected a name or \*/);
    expect(bad('$.a[?(@.tags == [])]')).toMatch(/Unexpected "\[" in filter/);
    expect(bad('$.a[?(1)]')).toMatch(/literal on its own/);
    expect(bad('$.a[?(@.b > )]')).toMatch(/Unexpected "\)"/);
    expect(bad('$.a[?' + '('.repeat(100) + '@' + ')'.repeat(100) + ']')).toMatch(/nested too deeply/);
  });
});
