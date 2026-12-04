// Post length as each platform counts it. Shared by thread-splitter.

const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const graphemes = (s: string): string[] => [...seg.segment(s)].map((x) => x.segment);
export const graphemeCount = (s: string): number => graphemes(s).length;

// Links: with a scheme, www., or a bare domain with a common TLD. Trailing punctuation is not part of the link.
const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"]+|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|co|id|dev|app|me|ly|gg|ai|xyz|info|edu|gov|so|tv|to|link|site|page)\b(?:\/[^\s<>"]*)?/gi;
const TRAIL = /[.,!?;:)\]'"]+$/;

export function findUrls(s: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  for (const m of s.matchAll(URL_RE)) {
    if (m.index > 0 && /[@\w]/.test(s[m.index - 1])) continue; // part of an email or a word
    const url = m[0].replace(TRAIL, '');
    out.push({ start: m.index, end: m.index + url.length });
  }
  return out;
}

/** Replace each link with a fixed-length placeholder (X and Mastodon count every link as 23). */
function withLinksAs(s: string, len: number): { text: string; links: number } {
  const urls = findUrls(s);
  let text = '', at = 0;
  for (const u of urls) { text += s.slice(at, u.start) + 'x'.repeat(len); at = u.end; }
  return { text: text + s.slice(at), links: urls.length };
}

// X (twitter-text v3): weight 1 for Latin-1 to Hangul Jamo and some punctuation, 2 for everything else
// (CJK, emoji). Every link counts 23. Text is NFC-normalised first.
const LIGHT: [number, number][] = [[0, 4351], [8192, 8205], [8208, 8223], [8242, 8247]];
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

export function xLength(s: string): number {
  const { text } = withLinksAs(s.normalize('NFC'), 23);
  let n = 0;
  for (const g of graphemes(text)) {
    if (EMOJI.test(g)) { n += 2; continue; }
    for (const ch of g) {
      const cp = ch.codePointAt(0)!;
      n += LIGHT.some(([a, b]) => cp >= a && cp <= b) ? 1 : 2;
    }
  }
  return n;
}

export const mastodonLength = (s: string): number => graphemeCount(withLinksAs(s, 23).text);

export type Counter = 'x' | 'mastodon' | 'graphemes';
export const counters: Record<Counter, (s: string) => number> = { x: xLength, mastodon: mastodonLength, graphemes: graphemeCount };

export interface Platform { id: string; name: string; limit: number; counter: Counter; note: string }

export const PLATFORMS: Platform[] = [
  { id: 'x', name: 'X post', limit: 280, counter: 'x', note: 'Links count as 23; emoji and CJK count as 2.' },
  { id: 'threads', name: 'Threads post', limit: 500, counter: 'graphemes', note: '' },
  { id: 'bluesky', name: 'Bluesky post', limit: 300, counter: 'graphemes', note: 'Counted in graphemes (an emoji is 1).' },
  { id: 'mastodon', name: 'Mastodon post', limit: 500, counter: 'mastodon', note: 'Default server limit; links count as 23.' },
  { id: 'instagram', name: 'Instagram caption', limit: 2200, counter: 'graphemes', note: 'Up to 30 hashtags; about 125 characters show before "more".' },
  { id: 'linkedin', name: 'LinkedIn post', limit: 3000, counter: 'graphemes', note: 'About 210 characters show before "see more".' },
  { id: 'tiktok', name: 'TikTok caption', limit: 4000, counter: 'graphemes', note: '' },
  { id: 'yt-title', name: 'YouTube title', limit: 100, counter: 'graphemes', note: 'About 70 characters show in search results.' },
  { id: 'yt-desc', name: 'YouTube description', limit: 5000, counter: 'graphemes', note: 'About 150 characters show before "more".' },
];

export const countFor = (p: Platform, s: string): number => counters[p.counter](s);

export interface Stats { characters: number; words: number; lines: number; hashtags: number; mentions: number; links: number }

export function stats(s: string): Stats {
  return {
    characters: graphemeCount(s),
    words: s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length,
    lines: s ? s.split('\n').length : 0,
    hashtags: (s.match(/(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu) ?? []).length,
    mentions: (s.match(/(?<![\p{L}\p{N}_.])@[A-Za-z0-9_](?:[A-Za-z0-9_.-]*[A-Za-z0-9_])?/gu) ?? []).length,
    links: findUrls(s).length,
  };
}
