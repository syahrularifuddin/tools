import { isObj, pathJoin, type JObj, type Json } from '../json-studio/logic';

export type Style = 'dot' | 'bracket';

/** Nested JSON → one level of "path": value. Empty objects/arrays are kept as {} / [] leaves. */
export function flatten(v: Json, style: Style = 'bracket'): JObj {
  const out: JObj = new Map();
  const dot = style === 'dot';
  const walk = (x: Json, path: string) => {
    if (Array.isArray(x) && x.length) x.forEach((y, i) => walk(y, pathJoin(path, i, dot)));
    else if (isObj(x) && x.size) for (const [k, y] of x) walk(y, pathJoin(path, k, dot));
    else out.set(path, x);
  };
  walk(v, '');
  return out;
}

type Seg = string | number;

/** Split a flat key into segments: a.b[0]["c.d"]['e'] → a, b, 0, c.d, e. Dot-separated digits are indexes when `numericIndex`. */
export function splitPath(path: string, numericIndex = true): Seg[] | string {
  const segs: Seg[] = [];
  let i = 0;
  if (path === '') return [''];
  while (i < path.length) {
    const c = path[i];
    if (c === '[') {
      const q = path[i + 1];
      if (q === '"' || q === "'") {
        let j = i + 2, raw = '';
        while (j < path.length && path[j] !== q) { if (path[j] === '\\') { raw += path[j] + (path[j + 1] ?? ''); j += 2; } else raw += path[j++]; }
        if (path[j] !== q || path[j + 1] !== ']') return `Unclosed quoted key at position ${i + 1}`;
        try { segs.push(JSON.parse(`"${q === "'" ? raw.replace(/\\'/g, "'").replace(/"/g, '\\"') : raw}"`)); }
        catch { return `Bad escape in quoted key at position ${i + 1}`; }
        i = j + 2;
      } else {
        const m = /^\[(\d+)\]/.exec(path.slice(i));
        if (!m) return `Expected [number] or ["key"] at position ${i + 1}`;
        segs.push(Number(m[1]));
        i += m[0].length;
      }
    } else {
      if (c === '.') { if (i === 0 || i === path.length - 1) return 'A path cannot start or end with a dot'; i++; }
      let j = i;
      while (j < path.length && path[j] !== '.' && path[j] !== '[') j++;
      const name = path.slice(i, j);
      if (!name && path[j] !== '[') return `Empty segment at position ${i + 1}`;
      if (name) segs.push(numericIndex && /^\d+$/.test(name) ? Number(name) : name);
      i = j;
    }
  }
  return segs;
}

const MAX_INDEX = 100000;

/** Flat "path": value object → nested JSON. */
export function unflatten(flat: Json, numericIndex = true): { value: Json } | { error: string } {
  if (!isObj(flat)) return { error: 'Expected a flat JSON object like {"a.b": 1}.' };
  if (flat.size === 1 && flat.has('')) return { value: flat.get('')! };
  let root: Json | undefined;
  const owner = new Map<Json, string>(); // container → key that created it (for messages)
  for (const [key, val] of flat) {
    const segs = splitPath(key, numericIndex);
    if (typeof segs === 'string') return { error: `Key "${key}": ${segs}` };
    root ??= typeof segs[0] === 'number' ? [] : new Map();
    let cur: Json = root;
    for (let n = 0; n < segs.length; n++) {
      const seg = segs[n];
      const last = n === segs.length - 1;
      if (typeof seg === 'number' && !Array.isArray(cur)) return { error: `Key "${key}": index [${seg}] used where "${owner.get(cur) ?? 'the top level'}" is an object` };
      if (typeof seg === 'string' && !isObj(cur)) return { error: `Key "${key}": property "${seg}" used where "${owner.get(cur) ?? 'the top level'}" is an array` };
      if (typeof seg === 'number' && seg > MAX_INDEX) return { error: `Key "${key}": index ${seg} is too large` };
      const get = (): Json | undefined => (Array.isArray(cur) ? cur[seg as number] : (cur as JObj).get(seg as string));
      const set = (x: Json) => {
        if (Array.isArray(cur)) { while (cur.length < (seg as number)) cur.push(null); cur[seg as number] = x; }
        else (cur as JObj).set(seg as string, x);
      };
      const existing = get();
      if (last) {
        if (existing !== undefined && existing !== null && (Array.isArray(existing) ? existing.length : isObj(existing) ? existing.size : true))
          return { error: `Key "${key}" conflicts with another key that sets the same path` };
        set(val);
      } else {
        if (existing === undefined || existing === null || (Array.isArray(existing) && !existing.length) || (isObj(existing) && !existing.size)) {
          const next: Json = typeof segs[n + 1] === 'number' ? [] : new Map();
          if (existing !== undefined && existing !== null && Array.isArray(existing) !== Array.isArray(next)) return { error: `Key "${key}" conflicts with an empty ${Array.isArray(existing) ? 'array' : 'object'} at the same path` };
          owner.set(next, segs.slice(0, n + 1).join('.'));
          set(next);
          cur = next;
        } else if (Array.isArray(existing) || isObj(existing)) cur = existing;
        else return { error: `Key "${key}" goes inside "${segs.slice(0, n + 1).join('.')}", which already holds a value` };
      }
    }
  }
  return { value: root ?? new Map() };
}
