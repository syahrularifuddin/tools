import { describe, expect, it } from 'vitest';
import { seeded, generate, validate, render, parseDay, splitList, TYPES, type Field } from './logic';
import { parseDelimited, toTable } from '../csv-studio/logic';

const ALL: Field[] = TYPES.map((t) => ({ name: t.value, type: t.value, min: t.value === 'integer' ? '1' : t.value === 'decimal' ? '0' : t.value.startsWith('date') ? '2024-02-28' : '', max: t.value === 'integer' ? '6' : t.value === 'decimal' ? '10' : t.value.startsWith('date') ? '2024-03-01' : '', list: 'red, green, blue' }));

describe('seeded generator', () => {
  it('is deterministic per seed and uniform-ish in [0, 1)', () => {
    const a = seeded('halo'), b = seeded('halo'), c = seeded('other');
    const xs = Array.from({ length: 10000 }, () => a());
    expect(Array.from({ length: 10000 }, () => b())).toEqual(xs);
    expect(c()).not.toBe(xs[0]);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(mean).toBeGreaterThan(0.48);
    expect(mean).toBeLessThan(0.52);
  });
});

describe('generate', () => {
  const rows = generate(ALL, 300, 'test', 'mix');
  const col = (name: string) => rows.map((r) => r[ALL.findIndex((f) => f.name === name)]);
  it('same seed, same rows; different seed, different rows', () => {
    expect(generate(ALL, 300, 'test', 'mix')).toEqual(rows);
    expect(generate(ALL, 5, 'test2', 'mix')).not.toEqual(rows.slice(0, 5));
    expect(generate(ALL, 5, 'test', 'mix')).toEqual(rows.slice(0, 5));
  });
  it('formats', () => {
    expect(col('id').slice(0, 3)).toEqual([1, 2, 3]);
    for (const u of col('uuid')) expect(u).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    for (const e of col('email')) expect(e).toMatch(/^[a-z]+\.[a-z]+\d*@example\.(com|net|org)$/);
    for (const p of col('phone')) expect(p).toMatch(/^(\+62 8\d{2}-\d{4}-\d{4}|\+1 \(\d{3}\) 555-01\d{2})$/);
    for (const ip of col('ipv4')) expect(ip).toMatch(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/);
    for (const c of col('color')) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    for (const u of col('url')) expect(u).toMatch(/^https:\/\/example\.(com|net|org)\/[a-z]+\/[a-z]+-\d+$/);
    for (const s of col('sentence')) expect(s).toMatch(/^[A-Z][a-z ]+\.$/);
    expect(new Set(col('boolean'))).toEqual(new Set([true, false]));
    expect(new Set(col('list'))).toEqual(new Set(['red', 'green', 'blue']));
  });
  it('ranges are inclusive and respected', () => {
    expect(new Set(col('integer'))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    for (const d of col('decimal')) { expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThanOrEqual(10); expect(Number(d).toFixed(2)).toBe(Number(d).toFixed(2)); }
    expect(new Set(col('date'))).toEqual(new Set(['2024-02-28', '2024-02-29', '2024-03-01'])); // leap day included
    for (const d of col('datetime')) expect(d >= '2024-02-28T00:00:00Z' && d <= '2024-03-01T23:59:59Z').toBe(true);
  });
  it('name, email and username belong to the same person', () => {
    const f: Field[] = [{ name: 'first', type: 'firstName' }, { name: 'last', type: 'lastName' }, { name: 'email', type: 'email' }, { name: 'city', type: 'city' }, { name: 'region', type: 'region' }];
    for (const [first, last, email, city, region] of generate(f, 50, 'p', 'id')) {
      expect(String(email).startsWith(`${String(first).toLowerCase()}.${String(last).toLowerCase()}`)).toBe(true);
      expect(typeof city).toBe('string');
      expect(region).not.toBe('');
    }
  });
  it('Indonesian locale uses Indonesian places and phones', () => {
    const r = generate([{ name: 'p', type: 'phone' }, { name: 'c', type: 'country' }, { name: 's', type: 'street' }], 20, 'x', 'id');
    for (const [p, c, s] of r) { expect(p).toMatch(/^\+62/); expect(c).toBe('Indonesia'); expect(s).toMatch(/^Jl\. .+ No\. \d+$/); }
  });
});

describe('validate', () => {
  const ok: Field[] = [{ name: 'a', type: 'integer', min: '1', max: '2' }];
  it('accepts a good schema', () => expect(validate(ok, 10)).toBeNull());
  it('rejects bad input with a precise message', () => {
    expect(validate([], 1)).toMatch(/at least one/);
    expect(validate(ok, 0)).toMatch(/Rows/);
    expect(validate(ok, 100_001)).toMatch(/Rows/);
    expect(validate(ok, 1.5)).toMatch(/Rows/);
    expect(validate([{ name: ' ', type: 'word' }], 1)).toBe('Field 1 needs a name.');
    expect(validate([{ name: 'a', type: 'word' }, { name: 'a', type: 'word' }], 1)).toMatch(/Two fields/);
    expect(validate([{ name: 'n', type: 'integer', min: '5', max: '1' }], 1)).toMatch(/Field 1 \(n\): the minimum/);
    expect(validate([{ name: 'n', type: 'integer', min: '1.2', max: '1.8' }], 1)).toMatch(/no whole number/);
    expect(validate([{ name: 'n', type: 'decimal', min: '', max: '1' }], 1)).toMatch(/minimum and maximum/);
    expect(validate([{ name: 'd', type: 'date', min: '2023-02-29', max: '2024-01-01' }], 1)).toMatch(/YYYY-MM-DD/);
    expect(validate([{ name: 'd', type: 'date', min: '2025-01-01', max: '2024-01-01' }], 1)).toMatch(/after/);
    expect(validate([{ name: 'l', type: 'list', list: ' , ' }], 1)).toMatch(/some values/);
    expect(validate([{ name: 'x', type: 'nope' }], 1)).toMatch(/unknown/);
  });
  it('helpers', () => {
    expect(parseDay('2024-02-29')).toBe(Date.UTC(2024, 1, 29));
    expect(parseDay('2023-02-29')).toBeNaN();
    expect(splitList('a, b\nc,,')).toEqual(['a', 'b', 'c']);
  });
});

describe('render', () => {
  const f: Field[] = [{ name: 'id', type: 'id' }, { name: 'ok', type: 'boolean' }, { name: 'full name', type: 'fullName' }];
  const rows = generate(f, 3, 'r', 'en');
  const o = { dialect: 'postgres' as const, table: 'people' };
  it('JSON keeps types', () => {
    const j = JSON.parse(render(f, rows, 'json', o));
    expect(j.length).toBe(3);
    expect(j[0].id).toBe(1);
    expect(typeof j[0].ok).toBe('boolean');
  });
  it('CSV round-trips', () => {
    const t = toTable(parseDelimited(render(f, rows, 'csv', o)), true);
    expect(t.headers).toEqual(['id', 'ok', 'full name']);
    expect(t.rows).toEqual(rows.map((r) => r.map(String)));
  });
  it('SQL and TypeScript', () => {
    expect(render(f, rows, 'sql', o)).toMatch(/^CREATE TABLE "people" \(\n {2}"id" INTEGER NOT NULL,\n {2}"ok" BOOLEAN NOT NULL,/);
    const ts = render(f, rows, 'ts', o);
    expect(ts).toMatch(/export interface Row \{\n {2}id: number;\n {2}ok: boolean;\n {2}"full name": string;\n\}/);
    expect(ts).toContain('{ id: 1, ok: ');
  });
});
