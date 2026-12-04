// Accidental doubles ("the the") and overused words.
import { STOP } from '../text-analyzer/logic';

const seg = new Intl.Segmenter(undefined, { granularity: 'word' });

export interface Double { word: string; start: number; firstEnd: number; end: number } // [start, end) covers both copies
export interface Overused { word: string; count: number; share: number }
export interface DupReq { text: string; skipCommon: boolean; min: number }
export interface Sample { start: number; before: string; match: string; after: string }
export interface DupResult { doubles: Double[]; samples: Sample[]; overused: Overused[]; words: number; fixed: string }

/** Same word twice in a row, separated only by whitespace. Case-insensitive; numbers ignored. */
export function findDoubles(text: string): Double[] {
  const out: Double[] = [];
  let prev: { k: string; start: number; end: number } | null = null;
  let gap = false; // only whitespace since `prev`
  for (const s of seg.segment(text)) {
    if (!s.isWordLike) {
      if (/^\s+$/u.test(s.segment)) gap = true; else prev = null;
      continue;
    }
    const k = s.segment.toLocaleLowerCase();
    const end = s.index + s.segment.length;
    if (prev && gap && prev.k === k && !/^\p{N}+$/u.test(k)) out.push({ word: s.segment, start: prev.start, firstEnd: prev.end, end });
    prev = { k, start: s.index, end };
    gap = false;
  }
  return out;
}

/** Remove the second copy of each double (and the space before it). "the the the" becomes "the". */
export function fixDoubles(text: string, doubles: Double[]): string {
  let out = '', at = 0;
  for (const d of doubles) {
    const from = Math.max(at, d.firstEnd);
    out += text.slice(at, from);
    at = Math.max(at, d.end);
  }
  return out + text.slice(at);
}

export function overused(text: string, skipCommon: boolean, min: number): { list: Overused[]; words: number } {
  const counts = new Map<string, number>();
  let words = 0;
  for (const s of seg.segment(text)) {
    if (!s.isWordLike) continue;
    words++;
    const k = s.segment.toLocaleLowerCase();
    if (/^\p{N}+$/u.test(k) || (skipCommon && (STOP.has(k) || [...k].length < 3))) continue;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const list = [...counts].filter(([, c]) => c >= min)
    .map(([word, count]) => ({ word, count, share: count / words }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, 100);
  return { list, words };
}

export function findDuplicates(r: DupReq): DupResult {
  const doubles = findDoubles(r.text);
  const o = overused(r.text, r.skipCommon, r.min);
  const flat = (t: string) => t.replace(/\s+/g, ' ');
  const samples = doubles.slice(0, 50).map((d) => ({
    start: d.start,
    before: flat(r.text.slice(Math.max(0, d.start - 30), d.start)),
    match: flat(r.text.slice(d.start, d.end)),
    after: flat(r.text.slice(d.end, d.end + 30)),
  }));
  return { doubles, samples, overused: o.list, words: o.words, fixed: fixDoubles(r.text, doubles) };
}
