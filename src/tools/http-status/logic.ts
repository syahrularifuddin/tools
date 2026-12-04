import type { RefItem } from './ref';

export { searchRef } from './ref';

export const classes: Record<string, string> = {
  '1': 'Informational', '2': 'Success', '3': 'Redirection', '4': 'Client error', '5': 'Server error',
};

/** Headline for a typed status code: its name, or its class if the number is unassigned. */
export function statusHeadline(q: string, items: RefItem[]): { label: string; value: string; sub?: string } | null {
  const m = q.trim().match(/^([1-5])\d\d$/);
  if (!m) return null;
  const hit = items.find((i) => i.id === q.trim());
  if (hit) return { label: `HTTP ${hit.id}`, value: hit.title.slice(4), sub: `${m[1]}xx ${classes[m[1]]}` };
  return { label: `HTTP ${q.trim()}`, value: 'Unassigned', sub: `Not a registered code; clients treat it like ${m[1]}00 (${classes[m[1]]}).` };
}
