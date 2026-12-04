import { describe, expect, it } from 'vitest';
import * as Y from 'yaml';
import { formatYaml, jsonToYaml, yamlToJson, type Out } from './logic';

const text = (o: Out) => { if ('problem' in o) throw new Error(o.problem.message); return o.text; };
const problem = (o: Out) => { if (!('problem' in o)) throw new Error('expected a problem'); return o.problem; };

describe('yamlToJson', () => {
  it('converts mappings, sequences and scalars (known answer)', () => {
    expect(text(yamlToJson(Y, 'name: Halo Tools\nversion: 2\ntags:\n  - private\n  - local\nowner:\n  city: Jakarta\n  active: true\nnote: ~\n', 2))).toBe(
      '{\n  "name": "Halo Tools",\n  "version": 2,\n  "tags": [\n    "private",\n    "local"\n  ],\n  "owner": {\n    "city": "Jakarta",\n    "active": true\n  },\n  "note": null\n}');
  });
  it('keeps key order, big integers and Unicode', () => {
    expect(text(yamlToJson(Y, 'b: 1\n2: x\na: 123456789012345678901234567890\nkota: "Jakarta ☀"', 0))).toBe('{"b":1,"2":"x","a":123456789012345678901234567890,"kota":"Jakarta ☀"}');
  });
  it('YAML 1.2 core schema: yes/no stay strings, 0o17 is octal', () => {
    expect(text(yamlToJson(Y, 'a: yes\nb: 0o17\nc: 1.5e3\nd: "007"', 0))).toBe('{"a":"yes","b":15,"c":1500,"d":"007"}');
  });
  it('resolves anchors and merges multiple documents into an array', () => {
    const o = yamlToJson(Y, 'a: &x [1, 2]\nb: *x\n---\nc: 3\n', 0);
    expect(text(o)).toBe('[{"a":[1,2],"b":[1,2]},{"c":3}]');
    expect('notes' in o && o.notes[0]).toMatch(/2 YAML documents/);
  });
  it('notes lossy values', () => {
    const o = yamlToJson(Y, 'x: .inf\n? [a, b]\n: 1\n', 0);
    expect(text(o)).toBe('{"x":null,"[\\"a\\",\\"b\\"]":1}');
    expect('notes' in o && o.notes.length).toBe(2);
  });
  it('reports errors with line and column', () => {
    const p = problem(yamlToJson(Y, 'a: 1\nb: [1, 2\nc: 3', 2));
    expect(p.line).toBeGreaterThan(1);
    expect(p.message).not.toMatch(/at line/);
    expect(p.frame).toContain('^');
    expect(problem(yamlToJson(Y, 'a: 1\na: 2', 2)).message).toMatch(/unique/i);
    expect(problem(yamlToJson(Y, 'a:\n\tb: 1', 2)).line).toBe(2);
  });
  it('empty input is null', () => expect(problem(yamlToJson(Y, '', 2)).message).toMatch(/empty/));
});

describe('jsonToYaml', () => {
  it('converts and quotes strings that would read as other types', () => {
    expect(text(jsonToYaml(Y, '{"s":"123","t":"true","n":null,"a":[1,{"x":"y"}],"big":12345678901234567890}', 2))).toBe(
      's: "123"\nt: "true"\n"n": null\na:\n  - 1\n  - x: "y"\nbig: 12345678901234567890\n');
  });
  it('quotes YAML 1.1 booleans so older parsers keep them as text', () => {
    expect(text(jsonToYaml(Y, '{"country":"no","a":"yes","b":"on","c":"y","d":"Off","e":true}', 2))).toBe(
      'country: "no"\na: "yes"\nb: "on"\nc: "y"\nd: "Off"\ne: true\n');
  });
  it('round-trips through YAML', () => {
    const json = '{"a":[1,2.5,"x: y","#hash",""],"b":{"c":null,"d":false},"e":"line1\\nline2"}';
    expect(text(yamlToJson(Y, text(jsonToYaml(Y, json, 4)), 0))).toBe(json);
  });
  it('reports JSON errors', () => expect(problem(jsonToYaml(Y, '{"a":}', 2))).toMatchObject({ line: 1, col: 6 }));
});

describe('formatYaml', () => {
  it('re-indents and keeps comments', () => {
    expect(text(formatYaml(Y, 'a:\n      b: 1   # note\nlist:\n- 1\n- 2\n', 4, false))).toBe('a:\n    b: 1 # note\nlist:\n    - 1\n    - 2\n');
  });
  it('sorts keys on request and keeps documents', () => {
    expect(text(formatYaml(Y, 'b: 1\na: 2\n---\nz: 1\n', 2, true))).toBe('a: 2\nb: 1\n---\nz: 1\n');
  });
});
