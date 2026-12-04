// Split long text into numbered posts that each fit a platform's limit.
// Prefers paragraph and sentence boundaries, then words, and cuts inside a word only when a single word is too long.
import { graphemes } from '../social-character-counter/logic';

export type Numbering = 'suffix' | 'prefix' | 'paren' | 'none';

export function decorate(body: string, i: number, n: number, numbering: Numbering): string {
  switch (numbering) {
    case 'suffix': return `${body} ${i}/${n}`;
    case 'prefix': return `${i}/${n} ${body}`;
    case 'paren': return `${body} (${i}/${n})`;
    default: return body;
  }
}

interface Unit { text: string; sep: string }

const sentenceSeg = new Intl.Segmenter('en', { granularity: 'sentence' });

function units(text: string): Unit[] {
  const out: Unit[] = [];
  let sep = '';
  for (const para of text.replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    if (out.length) sep = '\n\n';
    for (const line of para.split('\n')) {
      if (out.length && sep !== '\n\n') sep = '\n';
      for (const { segment } of sentenceSeg.segment(line)) {
        const t = segment.trim();
        if (t) { out.push({ text: t, sep: sep || ' ' }); sep = ''; }
      }
    }
  }
  return out;
}

/** Greedy packing for a given width of the "n" in i/n. */
function pack(us: Unit[], fits: (body: string) => boolean): string[] {
  const posts: string[] = [];
  let cur = '';
  const push = () => { if (cur) posts.push(cur); cur = ''; };
  const add = (piece: string, sep: string): boolean => {
    const next = cur ? cur + sep + piece : piece;
    if (fits(next)) { cur = next; return true; }
    return false;
  };
  for (const u of us) {
    if (add(u.text, u.sep)) continue;
    push();
    if (add(u.text, '')) continue;
    // Sentence too long on its own: words, then graphemes for a single overlong word.
    for (const w of u.text.split(/\s+/)) {
      if (add(w, ' ')) continue;
      push();
      if (add(w, '')) continue;
      for (const g of graphemes(w)) {
        if (add(g, '')) continue;
        push();
        cur = g; // one grapheme always goes in (a limit that small is rejected earlier)
      }
    }
  }
  push();
  return posts;
}

export interface SplitOptions { limit: number; count: (s: string) => number; numbering: Numbering }

export function validate(limit: number): string | null {
  if (!Number.isFinite(limit) || !Number.isInteger(limit)) return 'Enter a whole number.';
  if (limit < 20) return 'Use a limit of at least 20 so the numbering fits.';
  if (limit > 10000) return 'Use a limit of 10,000 or less.';
  return null;
}

export const MAX_TEXT = 20000;

// ponytail: every fit check recounts the whole post (O(text × limit)); fine up to MAX_TEXT and a 10,000 limit,
// make the counters incremental if either cap has to grow.
export function splitThread(text: string, { limit, count, numbering }: SplitOptions): string[] {
  const us = units(text);
  if (!us.length) return [];
  const whole = us.map((u, i) => (i ? u.sep : '') + u.text).join('');
  if (count(whole) <= limit) return [whole]; // one post needs no numbering
  // Reserve room for "i/n" at the widest n, widening until the post count fits the guess.
  let guess = 9;
  for (;;) {
    const w = guess;
    const posts = pack(us, (body) => count(decorate(body, w, w, numbering)) <= limit);
    if (numbering === 'none' || posts.length <= guess || guess >= 99999) {
      return posts.map((p, i) => decorate(p, i + 1, posts.length, numbering));
    }
    guess = guess * 10 + 9;
  }
}
