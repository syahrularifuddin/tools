// Infer a merged "shape" from JSON samples (also used by json-to-typescript), then a JSON Schema.
import { BigNum, isObj, type Json } from '../json-studio/logic';

export type Prim = 'null' | 'boolean' | 'integer' | 'number' | 'string' | 'object' | 'array';

export interface Shape {
  /** How many values were seen here (for an object property: in how many objects it appeared). */
  seen: number;
  types: Set<Prim>;
  /** Objects seen here; a property is required when its `seen` equals this. */
  objects: number;
  props: Map<string, Shape>;
  items: Shape | null;
  /** Detected string formats; '' means a string matched none. */
  formats: Set<string>;
}

const empty = (): Shape => ({ seen: 0, types: new Set(), objects: 0, props: new Map(), items: null, formats: new Set() });

const FORMATS: [string, RegExp][] = [
  ['date-time', /^\d{4}-\d{2}-\d{2}[Tt ]\d{2}:\d{2}:\d{2}(\.\d+)?([Zz]|[+-]\d{2}:\d{2})$/],
  ['date', /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/],
  ['time', /^\d{2}:\d{2}:\d{2}(\.\d+)?([Zz]|[+-]\d{2}:\d{2})?$/],
  ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/],
  ['uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i],
  ['uri', /^[a-z][a-z0-9+.-]*:\/\/\S+$/i],
  ['ipv4', /^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/],
];
export const detectFormat = (s: string) => FORMATS.find(([, re]) => re.test(s))?.[0] ?? '';

function isInt(v: number | bigint | BigNum): boolean {
  if (typeof v === 'bigint') return true;
  if (v instanceof BigNum) return /^-?\d+$/.test(v.raw);
  return Number.isInteger(v);
}

/** Merge one sample into a shape (mutates and returns it). */
export function addSample(shape: Shape, v: Json): Shape {
  shape.seen++;
  if (v === null) shape.types.add('null');
  else if (typeof v === 'boolean') shape.types.add('boolean');
  else if (typeof v === 'string') { shape.types.add('string'); shape.formats.add(detectFormat(v)); }
  else if (typeof v === 'number' || typeof v === 'bigint' || v instanceof BigNum) shape.types.add(isInt(v) ? 'integer' : 'number');
  else if (Array.isArray(v)) {
    shape.types.add('array');
    shape.items ??= empty();
    for (const x of v) addSample(shape.items, x);
  } else if (isObj(v)) {
    shape.types.add('object');
    shape.objects++;
    for (const [k, x] of v) {
      let p = shape.props.get(k);
      if (!p) shape.props.set(k, (p = empty()));
      addSample(p, x);
    }
  }
  return shape;
}

/** Shape of a value; array items are merged, so a list of examples reveals optional fields. */
export const inferShape = (v: Json): Shape => addSample(empty(), v);

/** Types in a stable order; integer is folded into number when both appear. */
export function typeList(s: Shape): Prim[] {
  const order: Prim[] = ['object', 'array', 'string', 'number', 'integer', 'boolean', 'null'];
  return order.filter((t) => s.types.has(t) && !(t === 'integer' && s.types.has('number')));
}

export interface SchemaOptions { formats: boolean; required: boolean; additional: boolean; title: string }

// The draft 2020-12 meta-schema identifier (an ID string, never fetched).
export const DRAFT_2020_12 = ['https:', '', 'json-schema.org', 'draft', '2020-12', 'schema'].join('/');

type Schema = Map<string, Json>;

export function toSchema(shape: Shape, o: SchemaOptions, root = true): Schema {
  const out: Schema = new Map();
  if (root) {
    out.set('$schema', DRAFT_2020_12);
    if (o.title.trim()) out.set('title', o.title.trim());
  }
  const types = typeList(shape);
  if (types.length === 1) out.set('type', types[0]);
  else if (types.length > 1) out.set('type', types);
  if (shape.types.has('string') && o.formats && shape.formats.size === 1) {
    const f = [...shape.formats][0];
    if (f) out.set('format', f);
  }
  if (shape.types.has('object')) {
    const props: Schema = new Map();
    const req: string[] = [];
    for (const [k, p] of shape.props) {
      props.set(k, toSchema(p, o, false));
      if (p.seen === shape.objects) req.push(k);
    }
    out.set('properties', props);
    if (o.required && req.length) out.set('required', req);
    if (!o.additional) out.set('additionalProperties', false);
  }
  if (shape.types.has('array')) out.set('items', shape.items && shape.items.seen ? toSchema(shape.items, o, false) : new Map());
  return out;
}
