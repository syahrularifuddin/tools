// Search index for the command palette. Built from meta.ts default exports only
// (lean fields), loaded with import() the first time the palette opens.
import type { ToolMeta } from './types';
import { categoryById } from './categories';

const metas = import.meta.glob<ToolMeta>('../tools/*/meta.ts', { eager: true, import: 'default' });

export interface Entry { slug: string; name: string; description: string; category: string; icon: string; terms: string }

export const index: Entry[] = Object.values(metas)
  .map((t) => ({
    slug: t.slug, name: t.name, description: t.description, icon: t.icon,
    category: categoryById[t.category].name,
    terms: [...(t.aliases ?? []), ...(t.keywords ?? [])].join(' ').toLowerCase(),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
