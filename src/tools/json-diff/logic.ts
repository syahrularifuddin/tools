import { isObj, kindOf, pathJoin, type Json } from '../json-studio/logic';

export interface Change { path: string; kind: 'added' | 'removed' | 'changed'; from?: Json; to?: Json }

/** Same leaf value? Numbers compare by value text, so 12345678901234567890 equals itself exactly. */
function same(a: Json, b: Json): boolean {
  const k = kindOf(a);
  if (k !== kindOf(b)) return false;
  return k === 'number' ? (typeof a === 'number' && typeof b === 'number' ? a === b : String(a) === String(b)) : a === b;
}

/** Structural differences from `a` to `b`. Object key order is ignored; arrays compare by position. */
export function diffJson(a: Json, b: Json, path = '$', out: Change[] = []): Change[] {
  if (isObj(a) && isObj(b)) {
    for (const [k, v] of a) {
      const p = pathJoin(path, k);
      if (b.has(k)) diffJson(v, b.get(k)!, p, out);
      else out.push({ path: p, kind: 'removed', from: v });
    }
    for (const [k, v] of b) if (!a.has(k)) out.push({ path: pathJoin(path, k), kind: 'added', to: v });
  } else if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const p = pathJoin(path, i);
      if (i >= b.length) out.push({ path: p, kind: 'removed', from: a[i] });
      else if (i >= a.length) out.push({ path: p, kind: 'added', to: b[i] });
      else diffJson(a[i], b[i], p, out);
    }
  } else if (!same(a, b)) out.push({ path, kind: 'changed', from: a, to: b });
  return out;
}
