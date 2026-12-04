import type { ToolExtras, ToolMeta } from './types';
import { categories } from './categories';

const metas = import.meta.glob<ToolMeta>('../tools/*/meta.ts', { eager: true, import: 'default' });

export const tools: ToolMeta[] = Object.values(metas).sort((a, b) => a.name.localeCompare(b.name));
const bySlug = new Map(tools.map((t) => [t.slug, t]));

for (const [file, t] of Object.entries(metas)) {
  if (!file.includes(`/${t.slug}/`)) throw new Error(`${file}: slug "${t.slug}" must match its folder`);
  if (!categories.some((c) => c.id === t.category)) throw new Error(`${t.slug}: unknown category ${t.category}`);
}

export function getTool(slug: string): ToolMeta {
  const t = bySlug.get(slug);
  if (!t) throw new Error(`unknown tool ${slug}`);
  return t;
}

export function toolsIn(category: string): ToolMeta[] {
  return tools.filter((t) => t.category === category);
}

/** Up to n related tools: explicit ones first, then same category. */
export function relatedTo(t: ToolMeta, n = 6): ToolMeta[] {
  const out: ToolMeta[] = [];
  for (const s of t.related ?? []) { const r = bySlug.get(s); if (r) out.push(r); }
  for (const r of toolsIn(t.category)) if (out.length < n && r.slug !== t.slug && !out.includes(r)) out.push(r);
  return out.slice(0, n);
}

/** Build-time extras (how/e2e), loaded lazily so they never reach the client index. */
const extras = import.meta.glob<ToolExtras>('../tools/*/meta.ts', { eager: true });
export function getExtras(slug: string): ToolExtras {
  return extras[`../tools/${slug}/meta.ts`] ?? {};
}
