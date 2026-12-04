// Shared by the B6 reference tools (http-status, mime-lookup, http-headers-reference, git-commands).
export interface RefItem {
  /** Unique key. */
  id: string;
  /** Bold first line, e.g. "404 Not Found" or "Cache-Control". */
  title: string;
  /** Filter group (one of the tool's group values). */
  group: string;
  /** Small label next to the title. */
  tag?: string;
  summary: string;
  detail?: string;
  /** Monospace snippet with its own copy button. */
  code?: string;
  /** Extra search words, not shown. */
  terms?: string;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/**
 * Filter by group ('' = all) and by every word of the query (AND, substring).
 * Matches in the title rank first, then the code, then anything else; ties keep the data order.
 */
export function searchRef(items: RefItem[], query: string, group = ''): RefItem[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const pool = group ? items.filter((i) => i.group === group) : items;
  if (!words.length) return pool;
  const q = words.join(' ');
  const scored: { item: RefItem; score: number; i: number }[] = [];
  pool.forEach((item, i) => {
    const title = norm(item.title);
    const code = norm(item.code ?? '');
    const all = `${title} ${norm(item.tag ?? '')} ${code} ${norm(item.summary)} ${norm(item.detail ?? '')} ${norm(item.terms ?? '')}`;
    if (!words.every((w) => all.includes(w))) return;
    const score = title === q || code === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : code.includes(q) ? 3 : 4;
    scored.push({ item, score, i });
  });
  return scored.sort((a, b) => a.score - b.score || a.i - b.i).map((x) => x.item);
}
