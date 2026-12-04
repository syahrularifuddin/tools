import { typeList, type Shape } from '../json-schema/logic';

export interface TsOptions { root: string; exportKw: boolean; useType: boolean }

/** "user_address" / "user-address" → "UserAddress"; keeps Unicode letters. */
export function pascal(s: string): string {
  const name = (s.match(/[\p{L}\p{N}]+/gu) ?? []).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  return !name ? 'Item' : /^\p{N}/u.test(name) ? `T${name}` : name;
}

/** Item name for an array key: categories → Category, boxes → Box, tags → Tag; otherwise …Item. */
export function singular(s: string): string {
  if (/ies$/i.test(s)) return s.slice(0, -3) + 'y';
  if (/(ss|sh|ch|x)es$/i.test(s)) return s.slice(0, -2);
  if (/[^su]s$/i.test(s)) return s.slice(0, -1);
  return `${s}Item`;
}

const key = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));

/** TypeScript declarations for a merged shape. Fields missing from some samples become optional (`?`). */
export function toTypeScript(shape: Shape, o: TsOptions): string {
  const used = new Set<string>();
  const decls: { name: string; fields: string[] }[] = [];
  const unique = (base: string) => { let n = base, i = 2; while (used.has(n)) n = `${base}${i++}`; used.add(n); return n; };
  const rootName = unique(pascal(o.root || 'Root'));

  const iface = (s: Shape, name: string): string => {
    const d = { name, fields: [] as string[] };
    decls.push(d);
    for (const [k, p] of s.props) d.fields.push(`  ${key(k)}${p.seen < s.objects ? '?' : ''}: ${typeOf(p, k)};`);
    return name;
  };
  const typeOf = (s: Shape, hint: string): string => {
    const parts = typeList(s).map((t) => {
      if (t === 'object') return s.props.size ? iface(s, unique(pascal(hint))) : 'Record<string, unknown>';
      if (t === 'array') {
        const it = s.items?.seen ? typeOf(s.items, singular(hint)) : 'unknown';
        return /[|&]/.test(it) ? `(${it})[]` : `${it}[]`;
      }
      return t === 'integer' ? 'number' : t;
    });
    return parts.length ? parts.join(' | ') : 'unknown';
  };

  const ex = o.exportKw ? 'export ' : '';
  let rootLine = '';
  if (typeList(shape).join() === 'object' && shape.props.size) iface(shape, rootName);
  else rootLine = `${ex}type ${rootName} = ${typeOf(shape, o.root || 'Root')};`;

  const blocks = decls.map((d) => o.useType
    ? `${ex}type ${d.name} = {\n${d.fields.join('\n')}\n};`
    : `${ex}interface ${d.name} {\n${d.fields.join('\n')}\n}`);
  return [rootLine, ...blocks].filter(Boolean).join('\n\n') + '\n';
}
