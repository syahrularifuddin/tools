// YAML ⇄ JSON and YAML formatting. The `yaml` library is passed in (the page loads it with import()).
import type * as YamlLib from 'yaml';
import { BigNum, compareKeys, forYaml, isObj, parseJson, problemAt, stringify, type JObj, type Json, type Problem } from '../json-studio/logic';

export type Yaml = typeof YamlLib;
export type Out = { text: string; notes: string[] } | { problem: Problem };

function yamlProblem(text: string, e: YamlLib.YAMLError): Problem {
  const msg = e.message.split('\n')[0].replace(/ at line \d+, column \d+:?$/, '');
  const pos = e.linePos?.[0];
  return problemAt(text, msg, pos?.line, pos?.col);
}

function parseDocs(Y: Yaml, text: string): YamlLib.Document.Parsed[] | Problem {
  const docs = Y.parseAllDocuments(text, { intAsBigInt: true, prettyErrors: true });
  if (!Array.isArray(docs) || !docs.length) return { message: 'The input is empty (or only comments).' };
  for (const d of docs) if (d.errors.length) return yamlProblem(text, d.errors[0]);
  return docs;
}

/** Library value → our JSON model. Non-string keys are written as text; .inf/.nan become null. */
function toJson(v: unknown, notes: Set<string>, depth = 0): Json {
  if (depth > 2000) throw new Error('Nesting deeper than 2000 levels');
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean' || typeof v === 'string') return v;
  if (typeof v === 'bigint') return Number.isSafeInteger(Number(v)) ? Number(v) : new BigNum(String(v));
  if (typeof v === 'number') {
    if (Number.isFinite(v)) return v;
    notes.add('.inf and .nan have no JSON equivalent and were written as null.');
    return null;
  }
  if (Array.isArray(v)) return v.map((x) => toJson(x, notes, depth + 1));
  if (v instanceof Map) {
    const out: JObj = new Map();
    for (const [k, x] of v) {
      let key: string;
      if (typeof k === 'string') key = k;
      else if (k === null || typeof k !== 'object') key = String(k);
      else { key = stringify(toJson(k, notes, depth + 1), ''); notes.add('Complex keys (lists or maps used as keys) were written as JSON text.'); }
      if (typeof k !== 'string' && typeof k !== 'object') notes.add('Non-string keys such as numbers or booleans became strings.');
      out.set(key, toJson(x, notes, depth + 1));
    }
    return out;
  }
  if (v instanceof Set) return [...v].map((x) => toJson(x, notes, depth + 1));
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

export function yamlToJson(Y: Yaml, text: string, indent: number): Out {
  const docs = parseDocs(Y, text);
  if (!Array.isArray(docs)) return { problem: docs };
  const notes = new Set<string>();
  try {
    const vals = docs.map((d) => toJson(d.toJS({ mapAsMap: true, maxAliasCount: 1000 }), notes));
    if (vals.length > 1) notes.add(`The input has ${vals.length} YAML documents, so the JSON is an array with one item per document.`);
    return { text: stringify(vals.length === 1 ? vals[0] : vals, indent), notes: [...notes] };
  } catch (e) {
    return { problem: { message: e instanceof Error ? e.message : String(e) } };
  }
}

export function jsonToYaml(Y: Yaml, text: string, indent: number): Out {
  const r = parseJson(text);
  if (!r.ok) return { problem: problemAt(text, r.error.message, r.error.line, r.error.col) };
  const notes = r.warnings;
  if (!isObj(r.value) && !Array.isArray(r.value)) notes.push('The JSON is a single value, so the YAML is a single scalar.');
  // Version 1.1 quotes strings that YAML 1.1 parsers read as booleans or numbers (no, on, y, 1_000).
  // Its !!omap tag is dropped so our Map objects stay plain mappings.
  const customTags = (tags: YamlLib.Tags) => tags.filter((t) => typeof t === 'string' || t.tag !== 'tag:yaml.org,2002:omap');
  return { text: Y.stringify(forYaml(r.value), { indent, lineWidth: 0, version: '1.1', customTags }), notes };
}

/** Re-indent YAML; comments, anchors and document markers are kept. */
export function formatYaml(Y: Yaml, text: string, indent: number, sortKeys: boolean): Out {
  const docs = parseDocs(Y, text);
  if (!Array.isArray(docs)) return { problem: docs };
  const keyText = (k: unknown) => String(Y.isScalar(k) ? k.value : k);
  if (sortKeys) for (const d of docs) Y.visit(d, { Map(_, map) { map.items.sort((a, b) => compareKeys(keyText(a.key), keyText(b.key))); } });
  const out = docs.map((d) => d.toString({ indent, lineWidth: 0 }));
  return { text: out.join(''), notes: docs.length > 1 ? [`${docs.length} documents`] : [] };
}
