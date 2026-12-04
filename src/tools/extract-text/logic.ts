// Pull URLs, emails, hashtags, mentions, numbers or phone numbers out of any text.

export type Kind = 'urls' | 'emails' | 'hashtags' | 'mentions' | 'numbers' | 'phones';

export const kinds: { id: Kind; label: string; one: string }[] = [
  { id: 'urls', label: 'URLs', one: 'URL' },
  { id: 'emails', label: 'Emails', one: 'email' },
  { id: 'hashtags', label: 'Hashtags', one: 'hashtag' },
  { id: 'mentions', label: 'Mentions', one: 'mention' },
  { id: 'numbers', label: 'Numbers', one: 'number' },
  { id: 'phones', label: 'Phone numbers', one: 'phone number' },
];

const RE: Record<Kind, RegExp> = {
  urls: /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/giu,
  emails: /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu,
  hashtags: /(?<![\p{L}\p{N}_&/#])#[\p{L}\p{M}\p{N}_]*[\p{L}\p{M}][\p{L}\p{M}\p{N}_]*/gu,
  mentions: /(?<![\p{L}\p{N}_.@])@[A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?/gu,
  numbers: /(?:(?<![\p{L}\p{N}.,])[-+−])?(?<![\p{N}.])(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[eE][-+]?\d+)?/gu,
  phones: /(?<![\p{L}\p{N}+])(?:\+|\(\+?)?\d[\d \t().\-/]{5,}\d(?![\p{L}\p{N}])/gu,
};

/** URLs often end a sentence or sit in brackets: drop trailing punctuation that isn't part of them. */
function trimUrl(u: string): string {
  let s = u.replace(/[.,;:!?'"*]+$/, '');
  while (s.endsWith(')') && (s.match(/\(/g)?.length ?? 0) < (s.match(/\)/g)?.length ?? 0)) s = s.slice(0, -1).replace(/[.,;:!?]+$/, '');
  return s;
}

const DATE = /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/;

function isPhone(p: string): boolean {
  const digits = p.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15 && !DATE.test(p.trim()) && !/^\d+\.\d+$/.test(p);
}

export interface ExtractOpts { unique: boolean; sort: boolean }

/** Key used for "unique": emails, hashtags and mentions are case-insensitive; phones compare digits. */
function key(kind: Kind, v: string): string {
  if (kind === 'phones') return v.replace(/[^\d+]/g, '');
  if (kind === 'urls') return v;
  return v.toLocaleLowerCase();
}

export function extract(text: string, kind: Kind, o: ExtractOpts = { unique: true, sort: false }): { items: string[]; found: number } {
  let items = [...text.matchAll(RE[kind])].map((m) => m[0]);
  if (kind === 'urls') items = items.map(trimUrl);
  if (kind === 'emails') items = items.map((e) => e.replace(/^[._%+-]+/, ''));
  if (kind === 'numbers') items = items.map((n) => n.replace('−', '-'));
  if (kind === 'phones') items = items.map((p) => p.trim()).filter(isPhone);
  const found = items.length;
  if (o.unique) {
    const seen = new Set<string>();
    items = items.filter((v) => { const k = key(kind, v); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  if (o.sort) {
    if (kind === 'numbers') items = [...items].sort((a, b) => Number(a.replace(/,/g, '')) - Number(b.replace(/,/g, '')));
    else items = [...items].sort(new Intl.Collator(undefined, { sensitivity: 'base', numeric: true }).compare);
  }
  return { items, found };
}
