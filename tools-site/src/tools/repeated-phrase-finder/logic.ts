// Repeated phrases: word n-grams that occur more than once. Phrases never cross punctuation.
import { STOP } from '../text-analyzer/logic';

const seg = new Intl.Segmenter(undefined, { granularity: 'word' });

export interface PhraseReq { text: string; minN: number; maxN: number; minCount: number; skipSub: boolean; skipCommon: boolean }
export interface Phrase { phrase: string; n: number; count: number }
export interface PhraseResult { phrases: Phrase[]; total: number; words: number }

export const LIMIT = 200;

/** Runs of words with only spaces (or line breaks) between them. */
export function chunks(text: string): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  for (const s of seg.segment(text)) {
    if (s.isWordLike) cur.push(s.segment.toLocaleLowerCase());
    else if (!/^\s+$/u.test(s.segment)) { if (cur.length) out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
}

export function validate(r: PhraseReq): string | null {
  if (!Number.isInteger(r.minN) || !Number.isInteger(r.maxN) || r.minN < 2 || r.maxN > 6) return 'Phrase length must be whole words from 2 to 6.';
  if (r.minN > r.maxN) return 'Shortest phrase can’t be longer than the longest.';
  if (!Number.isInteger(r.minCount) || r.minCount < 2) return 'Minimum count must be a whole number of at least 2.';
  return null;
}

export function findPhrases(r: PhraseReq): PhraseResult {
  if (validate(r)) return { phrases: [], total: 0, words: 0 };
  const counts = new Map<string, number>();
  let words = 0;
  for (const c of chunks(r.text)) {
    words += c.length;
    for (let n = r.minN; n <= Math.min(r.maxN, c.length); n++) {
      for (let i = 0; i + n <= c.length; i++) {
        const k = c.slice(i, i + n).join(' ');
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
  }
  // A phrase that only ever appears inside one longer repeated phrase adds nothing: drop it.
  const len = (k: string) => k.split(' ').length;
  const covered = new Set<string>();
  if (r.skipSub) {
    for (const [k, c] of counts) {
      if (c < r.minCount || len(k) <= r.minN) continue;
      const w = k.split(' ');
      for (const part of [w.slice(1).join(' '), w.slice(0, -1).join(' ')]) if (counts.get(part) === c) covered.add(part);
    }
  }
  const all: Phrase[] = [];
  for (const [k, count] of counts) {
    const n = len(k);
    if (count < r.minCount || covered.has(k)) continue;
    if (r.skipCommon && k.split(' ').every((w) => STOP.has(w))) continue;
    all.push({ phrase: k, n, count });
  }
  all.sort((a, b) => b.count - a.count || b.n - a.n || a.phrase.localeCompare(b.phrase));
  return { phrases: all.slice(0, LIMIT), total: all.length, words };
}
