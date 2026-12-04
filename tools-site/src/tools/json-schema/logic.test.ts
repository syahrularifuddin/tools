import { describe, expect, it } from 'vitest';
import { parseJson, stringify } from '../json-studio/logic';
import { detectFormat, inferShape, toSchema, typeList, DRAFT_2020_12 } from './logic';

const j = (t: string) => { const r = parseJson(t); if (!r.ok) throw new Error(r.error.message); return r.value; };
const opts = { formats: true, required: true, additional: true, title: '' };
const schema = (t: string, o = opts) => JSON.parse(stringify(toSchema(inferShape(j(t)), o), ''));

describe('toSchema', () => {
  it('describes a simple object', () => {
    expect(schema('{"a":1,"b":"x","c":true,"d":null}')).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: { a: { type: 'integer' }, b: { type: 'string' }, c: { type: 'boolean' }, d: { type: 'null' } },
      required: ['a', 'b', 'c', 'd'],
    });
    expect(DRAFT_2020_12).toBe('https://json-schema.org/draft/2020-12/schema');
  });
  it('merges array items: optional fields, mixed types, integer + number = number', () => {
    const s = schema('[{"id":1,"v":1},{"id":2,"v":2.5,"note":null},{"id":3,"v":3,"note":"x"}]');
    expect(s.type).toBe('array');
    expect(s.items.required).toEqual(['id', 'v']);
    expect(s.items.properties.v).toEqual({ type: 'number' });
    expect(s.items.properties.note).toEqual({ type: ['string', 'null'] });
  });
  it('detects formats only when all strings agree', () => {
    expect(schema('["2024-02-29","2025-01-01"]').items).toEqual({ type: 'string', format: 'date' });
    expect(schema('["2024-02-29","hello"]').items).toEqual({ type: 'string' });
    expect(schema('["a@b.co"]', { ...opts, formats: false }).items).toEqual({ type: 'string' });
  });
  it('handles empty arrays, nesting, options and big integers', () => {
    expect(schema('{"a":[]}').properties.a).toEqual({ type: 'array', items: {} });
    expect(schema('{"o":{"p":{"q":[[1]]}}}').properties.o.properties.p.properties.q).toEqual({ type: 'array', items: { type: 'array', items: { type: 'integer' } } });
    expect(schema('{"a":1}', { ...opts, required: false, additional: false, title: ' Thing ' })).toMatchObject({ title: 'Thing', additionalProperties: false });
    expect(schema('{"a":1}', { ...opts, required: false }).required).toBeUndefined();
    expect(schema('12345678901234567890')).toMatchObject({ type: 'integer' });
    expect(schema('1.5e400')).toMatchObject({ type: 'number' });
  });
  it('keeps Unicode keys', () => expect(Object.keys(schema('{"kota ☀":1}').properties)).toEqual(['kota ☀']));
});

describe('helpers', () => {
  it('detects formats', () => {
    expect(detectFormat('2024-05-01T10:00:00Z')).toBe('date-time');
    expect(detectFormat('2024-13-01')).toBe('');
    expect(detectFormat('123e4567-e89b-12d3-a456-426614174000')).toBe('uuid');
    expect(detectFormat('192.168.1.256')).toBe('');
    expect(detectFormat('10.0.0.1')).toBe('ipv4');
  });
  it('orders types', () => expect(typeList(inferShape(j('[1,"a",null,1.5,{}]')).items!)).toEqual(['object', 'string', 'number', 'null']));
  it('counts property presence', () => expect(inferShape(j('[{"a":1},{}]')).items!.props.get('a')!.seen).toBe(1));
});
