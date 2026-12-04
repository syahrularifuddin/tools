import type { Template } from './data';

export interface CombineOpts { dedupe: boolean; extra: string }

/**
 * One .gitignore from the chosen templates, in the order they were picked, then custom lines.
 * With `dedupe`, a pattern already written by an earlier section is left out of later ones.
 */
export function combine(all: Template[], ids: string[], { dedupe, extra }: CombineOpts): string {
  const byId = new Map(all.map((t) => [t.id, t]));
  const chosen = ids.map((id) => byId.get(id)).filter((t): t is Template => !!t);
  const custom = extra.split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l.trim());
  const seen = new Set<string>();
  const out: string[] = [];
  const section = (title: string, lines: string[]) => {
    const keep = dedupe ? lines.filter((l) => l.startsWith('#') || !seen.has(l)) : lines;
    for (const l of keep) seen.add(l);
    if (!keep.length) return;
    if (out.length) out.push('');
    out.push(`# ${title}`, ...keep);
  };
  for (const t of chosen) section(t.name, t.body.split('\n'));
  if (custom.length) section('Custom', custom);
  if (!out.length) return '';
  return `# .gitignore for ${[...chosen.map((t) => t.name), ...(custom.length ? ['custom rules'] : [])].join(', ')}\n\n${out.join('\n')}\n`;
}

/** Templates whose name or id contains the query (case-insensitive). */
export function filterTemplates(all: Template[], q: string): Template[] {
  const s = q.trim().toLowerCase();
  return s ? all.filter((t) => t.name.toLowerCase().includes(s) || t.id.includes(s) || t.group.toLowerCase().includes(s)) : all;
}

/** Toggle an id in the selection, keeping pick order. */
export function toggle(sel: string[], id: string): string[] {
  return sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
}
