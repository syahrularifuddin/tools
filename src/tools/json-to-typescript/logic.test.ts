import { describe, expect, it } from 'vitest';
import { parseJson } from '../json-studio/logic';
import { inferShape } from '../json-schema/logic';
import { pascal, singular, toTypeScript } from './logic';

const ts = (t: string, o: Partial<{ root: string; exportKw: boolean; useType: boolean }> = {}) => {
  const r = parseJson(t);
  if (!r.ok) throw new Error(r.error.message);
  return toTypeScript(inferShape(r.value), { root: 'Root', exportKw: true, useType: false, ...o });
};

describe('toTypeScript', () => {
  it('writes interfaces for nested objects, parent first', () => {
    expect(ts('{"id":1,"name":"Ana","owner":{"city":"Jakarta"},"tags":["a"],"ok":true}')).toBe(
      'export interface Root {\n  id: number;\n  name: string;\n  owner: Owner;\n  tags: string[];\n  ok: boolean;\n}\n\nexport interface Owner {\n  city: string;\n}\n');
  });
  it('marks fields missing from some samples optional and merges types', () => {
    expect(ts('[{"id":1,"v":null},{"id":2,"v":"x","extra":[1,"a"]}]', { root: 'users' })).toBe(
      'export type Users = User[];\n\nexport interface User {\n  id: number;\n  v: string | null;\n  extra?: (string | number)[];\n}\n');
  });
  it('handles empty arrays and objects, odd keys, name clashes and options', () => {
    expect(ts('{"a":[],"b":{},"first name":1,"x":{"x":{"k":1}}}', { exportKw: false, useType: true })).toBe(
      'type Root = {\n  a: unknown[];\n  b: Record<string, unknown>;\n  "first name": number;\n  x: X;\n};\n\ntype X = {\n  x: X2;\n};\n\ntype X2 = {\n  k: number;\n};\n');
  });
  it('handles scalars and big numbers', () => {
    expect(ts('"hi"')).toBe('export type Root = string;\n');
    expect(ts('12345678901234567890')).toBe('export type Root = number;\n');
    expect(ts('[]')).toBe('export type Root = unknown[];\n');
  });
  it('names things', () => {
    expect(pascal('user_address-line')).toBe('UserAddressLine');
    expect(pascal('2fa')).toBe('T2fa');
    expect(pascal('ünïcode')).toBe('Ünïcode');
    expect(pascal('$$')).toBe('Item');
    expect(['categories', 'boxes', 'tags', 'status', 'data'].map(singular)).toEqual(['category', 'box', 'tag', 'statusItem', 'dataItem']);
  });
});
