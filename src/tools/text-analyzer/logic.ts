// Text statistics with Intl.Segmenter, so words and characters are counted the way people see
// them: "café" is 4 characters even when typed as e + combining accent, a family emoji is 1,
// and Chinese or Thai text without spaces still splits into words.

export interface Stats {
  words: number;
  chars: number;        // user-perceived characters (grapheme clusters)
  charsNoSpaces: number;
  letters: number;      // graphemes that start with a letter or digit
  bytes: number;        // UTF-8
  sentences: number;
  paragraphs: number;   // blocks separated by blank lines
  lines: number;        // non-empty lines
  syllables: number;    // English estimate, for Flesch
  readingSec: number;
  speakingSec: number;
  flesch: number | null; // null when the text is not mostly English letters or too short
  avgWordLen: number;
  longestWord: string;
  top: { word: string; count: number }[];
}

// Common English function words, left out of "top words" when `skipCommon` is on.
export const STOP = new Set(('a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each even few for from further had has have having he her here hers him his how i if in into is it its itself just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours ' +
  'ini itu dan yang di ke dari untuk dengan pada adalah tidak juga atau akan sudah saya kami kita mereka dia ada').split(' '));

const wordSeg = new Intl.Segmenter(undefined, { granularity: 'word' });
const graphemeSeg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const sentenceSeg = new Intl.Segmenter('en', { granularity: 'sentence' });

export function words(text: string): string[] {
  const out: string[] = [];
  for (const s of wordSeg.segment(text)) if (s.isWordLike) out.push(s.segment);
  return out;
}

/** English syllable estimate: vowel groups, minus a silent final e, at least one. */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  return Math.max(1, trimmed.match(/[aeiouy]{1,2}/g)?.length ?? 0);
}

/** Flesch reading ease: 206.835 − 1.015 × (words / sentences) − 84.6 × (syllables / words). */
export function flesch(w: number, s: number, syl: number): number {
  return 206.835 - 1.015 * (w / s) - 84.6 * (syl / w);
}

export function fleschLabel(score: number): string {
  if (score >= 90) return 'Very easy';
  if (score >= 80) return 'Easy';
  if (score >= 70) return 'Fairly easy';
  if (score >= 60) return 'Plain English';
  if (score >= 50) return 'Fairly difficult';
  if (score >= 30) return 'Difficult';
  return 'Very difficult';
}

export interface AnalyzeOpts { wpm: number; speakWpm: number; skipCommon: boolean; topN?: number }
export type AnalyzeReq = AnalyzeOpts & { text: string };

export function analyze(text: string, o: AnalyzeOpts = { wpm: 238, speakWpm: 150, skipCommon: true }): Stats {
  const ws = words(text);
  let chars = 0, spaces = 0, letters = 0;
  for (const { segment } of graphemeSeg.segment(text)) {
    chars++;
    if (/^\s/u.test(segment)) spaces++;
    else if (/^[\p{L}\p{N}]/u.test(segment)) letters++;
  }
  let sentences = 0;
  for (const { segment } of sentenceSeg.segment(text)) if (/[\p{L}\p{N}]/u.test(segment)) sentences++;
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const lines = text.split('\n').filter((l) => l.trim()).length;

  const counts = new Map<string, number>();
  let syl = 0, latin = 0, wordChars = 0, longestWord = '';
  for (const w of ws) {
    syl += syllables(w);
    if (/^[A-Za-z'’-]+$/.test(w)) latin++;
    const len = [...w].length;
    wordChars += len;
    if (len > [...longestWord].length) longestWord = w;
    const k = w.toLocaleLowerCase();
    if (o.skipCommon && (STOP.has(k) || /^\d+$/.test(k))) continue;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const top = [...counts].map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, o.topN ?? 10);
  const n = ws.length;
  const english = n >= 3 && latin / n >= 0.8;
  return {
    words: n, chars, charsNoSpaces: chars - spaces, letters,
    bytes: new TextEncoder().encode(text).length,
    sentences, paragraphs, lines, syllables: syl,
    readingSec: o.wpm > 0 ? (n / o.wpm) * 60 : 0,
    speakingSec: o.speakWpm > 0 ? (n / o.speakWpm) * 60 : 0,
    flesch: english ? flesch(n, Math.max(1, sentences), syl) : null,
    avgWordLen: n ? wordChars / n : 0,
    longestWord, top,
  };
}

/** "45 sec", "3 min 20 sec", "1 hr 5 min". Rounded to whole seconds. */
export function fmtDuration(sec: number): string {
  const t = Math.round(sec);
  if (t < 60) return `${t} sec`;
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  if (h) return `${h} hr${m ? ` ${m} min` : ''}`;
  return `${m} min${s ? ` ${s} sec` : ''}`;
}
