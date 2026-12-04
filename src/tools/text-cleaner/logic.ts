// Line-by-line text clean-up. Steps run in a fixed order (see `steps`), each switched on by an option.

export type SortMode = 'none' | 'alpha' | 'natural' | 'length';
export type NumberMode = 'none' | 'add' | 'remove';

export type CleanOpts = {
  html: boolean;      // strip HTML tags (needs `stripHtml`, a DOMParser in the browser)
  smart: boolean;     // curly quotes, dashes and ellipsis → plain ASCII
  trim: boolean;      // trim each line
  spaces: boolean;    // collapse runs of spaces and tabs to one space, trim line ends
  empty: boolean;     // remove blank lines
  dedupe: boolean;    // remove repeated lines (first one kept)
  ci: boolean;        // ignore case when de-duplicating and sorting
  sort: SortMode;
  reverse: boolean;   // reverse the order (after sorting)
  shuffle: boolean;
  numbers: NumberMode;
};

export const off: CleanOpts = {
  html: false, smart: false, trim: false, spaces: false, empty: false, dedupe: false, ci: false,
  sort: 'none', reverse: false, shuffle: false, numbers: 'none',
};

const SMART: Record<string, string> = {
  '‘': "'", '’': "'", '‚': "'", '‛': "'", '′': "'", '‹': "'", '›': "'",
  '“': '"', '”': '"', '„': '"', '‟': '"', '″': '"', '«': '"', '»': '"',
  '–': '-', '‒': '-', '−': '-', '—': '--', '―': '--', '…': '...', '\u00a0': ' ', '\u202f': ' ',
};

export function straighten(s: string): string {
  return s.replace(/[‘’‚‛′‹›“”„‟″«»–‒−—―…\u00a0\u202f]/g, (c) => SMART[c]);
}

/** "1. ", " 12) ", "3: ", "4 | ", "5\t" at the start of a line. */
const NUMBERED = /^\s*\d+(?:\s*[.):|\]]\s?|\t| )/;

export function removeNumbers(line: string): string {
  return line.replace(NUMBERED, '');
}

export function addNumbers(lines: string[]): string[] {
  const w = String(lines.length).length;
  return lines.map((l, i) => `${String(i + 1).padStart(w, ' ')}. ${l}`);
}

function sortLines(lines: string[], mode: SortMode, ci: boolean): string[] {
  if (mode === 'none') return lines;
  const col = new Intl.Collator(undefined, { numeric: mode === 'natural', sensitivity: ci ? 'accent' : 'variant' });
  if (mode === 'length') {
    // Grapheme length would be nicer, but code points are close enough and much faster.
    const len = (s: string) => [...s].length;
    return lines.map((l) => [len(l), l] as const).sort((a, b) => a[0] - b[0] || col.compare(a[1], b[1])).map((x) => x[1]);
  }
  return [...lines].sort(col.compare);
}

export interface CleanResult { text: string; linesIn: number; linesOut: number }

export function clean(
  text: string,
  o: CleanOpts,
  tools: { stripHtml?: (s: string) => string; shuffle?: <T>(a: readonly T[]) => T[] } = {},
): CleanResult {
  let t = text.replace(/\r\n?/g, '\n');
  const linesIn = t ? t.split('\n').length : 0;
  if (o.html && tools.stripHtml) t = tools.stripHtml(t);
  if (o.smart) t = straighten(t);
  let lines = t.split('\n');
  if (o.numbers === 'remove') lines = lines.map(removeNumbers);
  if (o.trim) lines = lines.map((l) => l.trim());
  if (o.spaces) lines = lines.map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim());
  if (o.empty) lines = lines.filter((l) => l.trim() !== '');
  if (o.dedupe) {
    const seen = new Set<string>();
    lines = lines.filter((l) => {
      if (l.trim() === '') return true; // blank lines separate paragraphs; leave them
      const k = o.ci ? l.toLocaleLowerCase() : l;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  lines = sortLines(lines, o.sort, o.ci);
  if (o.reverse) lines.reverse();
  if (o.shuffle && tools.shuffle) lines = tools.shuffle(lines);
  if (o.numbers === 'add') lines = addNumbers(lines);
  const out = lines.join('\n');
  return { text: out, linesIn, linesOut: out ? lines.length : 0 };
}

/** Starting options and sample text for each preset page (`preset` prop). */
export const presets: Record<string, { opts: Partial<CleanOpts>; sample: string }> = {
  '': { opts: { trim: true, spaces: true, empty: true, dedupe: true }, sample: '  Milk   and honey\n\nBread\nMilk and honey\n   eggs  \n\nBread' },
  dedupe: { opts: { dedupe: true }, sample: 'apple\nbanana\napple\ncherry\nbanana\ndate' },
  sort: { opts: { sort: 'alpha' }, sample: 'pear\napple\nfig\nbanana\ncherry' },
  reverse: { opts: { reverse: true }, sample: 'first\nsecond\nthird\nfourth' },
  empty: { opts: { empty: true }, sample: 'one\n\ntwo\n\n\nthree\n   \nfour' },
  shuffle: { opts: { shuffle: true }, sample: 'Ana\nBudi\nCitra\nDewi\nEko\nFajar' },
  trim: { opts: { trim: true }, sample: '   indented line\ntrailing spaces   \n\t tabbed line' },
  spaces: { opts: { spaces: true }, sample: 'Too    many   spaces\n  here   as well  ' },
  numbers: { opts: { numbers: 'add' }, sample: 'Preheat the oven\nMix the batter\nBake for 30 minutes' },
  smart: { opts: { smart: true }, sample: '“Curly quotes” — and it’s… done' },
  html: { opts: { html: true }, sample: '<h1>Weekly notes</h1>\n<p>Hello <b>team</b> &amp; friends.</p>\n<ul><li>Ship it</li><li>Test it</li></ul>' },
};
