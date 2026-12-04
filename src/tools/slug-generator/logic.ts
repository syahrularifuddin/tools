// URL slugs: transliterate accents to ASCII, keep letters and digits, join words with a separator.

// Letters that Unicode decomposition does not reduce to ASCII.
const MAP: Record<string, string> = {
  ß: 'ss', ẞ: 'SS', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D',
  ł: 'l', Ł: 'L', þ: 'th', Þ: 'TH', ı: 'i', ħ: 'h', Ħ: 'H', ŋ: 'n', Ŋ: 'N',
};

export interface SlugOpts {
  sep: string;       // '-', '_' or '.'
  lower: boolean;
  max: number;       // 0 = no limit
  ascii: boolean;    // transliterate and drop non-ASCII letters
  and: boolean;      // "&" becomes "and"
}

export const defaults: SlugOpts = { sep: '-', lower: true, max: 0, ascii: true, and: true };

export function slugify(text: string, o: SlugOpts = defaults): string {
  let t = o.and ? text.replace(/&/g, ' and ') : text;
  t = t.replace(/['’]/g, '');
  if (o.ascii) t = t.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^ -~]/g, (c) => MAP[c] ?? ' ');
  if (o.lower) t = t.toLowerCase();
  const words = t.split(o.ascii ? /[^A-Za-z0-9]+/ : /[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  let slug = words.join(o.sep);
  if (o.max > 0 && slug.length > o.max) {
    // Cut at a word boundary when one exists inside the limit.
    const cut = slug.slice(0, o.max + 1);
    const at = cut.lastIndexOf(o.sep);
    slug = at > 0 ? cut.slice(0, at) : slug.slice(0, o.max);
  }
  return slug;
}

/** One slug per non-empty line. */
export function slugLines(text: string, o: SlugOpts = defaults): { line: string; slug: string }[] {
  return text.split('\n').filter((l) => l.trim()).map((line) => ({ line: line.trim(), slug: slugify(line, o) }));
}
