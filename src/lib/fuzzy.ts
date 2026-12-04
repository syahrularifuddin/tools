// Small fuzzy ranker for tool search. Scores name > aliases/keywords > description.
export interface Searchable { name: string; description: string; terms: string; category?: string }

function subsequence(q: string, s: string): number {
  // All query chars in order; reward consecutive runs and word starts.
  let qi = 0, score = 0, run = 0;
  for (let i = 0; i < s.length && qi < q.length; i++) {
    if (s[i] === q[qi]) {
      run++; qi++;
      score += run * 2 + (i === 0 || s[i - 1] === ' ' || s[i - 1] === '-' ? 3 : 0);
    } else run = 0;
  }
  return qi === q.length ? score : 0;
}

export function scoreOne(query: string, e: Searchable): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const name = e.name.toLowerCase();
  const desc = e.description.toLowerCase();
  const cat = (e.category ?? '').toLowerCase();
  let total = 0;
  for (const w of q.split(/\s+/)) {
    let s = 0;
    if (name === w) s = 100;
    else if (name.startsWith(w)) s = 80;
    else if (new RegExp(`(^|[\\s-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(name)) s = 60;
    else if (name.includes(w)) s = 45;
    else if (e.terms.includes(w)) s = 40;
    else if (cat.includes(w)) s = 25;
    else if (desc.includes(w)) s = 20;
    else if (w.length > 2) s = Math.min(30, subsequence(w, name));
    if (s === 0) return 0; // every word must match something
    total += s;
  }
  return total;
}

export function search<T extends Searchable>(query: string, items: T[], limit = 50): T[] {
  if (!query.trim()) return items.slice(0, limit);
  return items
    .map((e) => ({ e, s: scoreOne(query, e) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.e.name.localeCompare(b.e.name))
    .slice(0, limit)
    .map((x) => x.e);
}
