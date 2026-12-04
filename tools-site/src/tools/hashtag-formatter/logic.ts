// Turn keywords or phrases into clean hashtags.

export type Case = 'camel' | 'lower' | 'keep';

export interface Options { style: Case; dedupe: boolean; limit: number; stripAccents: boolean }

export interface Result { tags: string[]; duplicates: number; dropped: number; invalid: string[] }

/** Phrases: split on commas, semicolons and line breaks if there are any, otherwise on spaces and existing #. */
export function phrases(input: string): string[] {
  const list = /[,;\n]/.test(input) ? input.split(/[,;\n]+/) : input.split(/[\s#]+/);
  return list.map((p) => p.trim()).filter(Boolean);
}

const cap = (w: string) => w.charAt(0).toLocaleUpperCase() + w.slice(1);

export function toTag(phrase: string, style: Case, stripAccents: boolean): string {
  let p = phrase.normalize('NFC');
  if (stripAccents) p = p.normalize('NFD').replace(/\p{M}/gu, '');
  // Words are runs of letters, marks, digits and underscores; everything else separates them.
  const words = p.replace(/^#+/, '').match(/[\p{L}\p{M}\p{N}_]+/gu) ?? [];
  const joined = style === 'camel' ? words.map(cap).join('') : words.join('');
  return style === 'lower' ? joined.toLocaleLowerCase() : joined;
}

export function formatHashtags(input: string, o: Options): Result {
  const seen = new Set<string>();
  const tags: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const p of phrases(input)) {
    const t = toTag(p, o.style, o.stripAccents);
    if (!t || !/\p{L}/u.test(t)) { invalid.push(p); continue; } // all-digit tags don't link on most platforms
    const key = t.toLocaleLowerCase();
    if (o.dedupe && seen.has(key)) { duplicates++; continue; }
    seen.add(key);
    tags.push(`#${t}`);
  }
  const keep = o.limit > 0 ? tags.slice(0, o.limit) : tags;
  return { tags: keep, duplicates, dropped: tags.length - keep.length, invalid };
}
