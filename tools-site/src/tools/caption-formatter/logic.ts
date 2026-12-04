// Captions that keep their layout on Instagram and similar apps, which drop empty lines,
// leading spaces and the line break after trailing spaces.

export const FILLERS = {
  braille: '⠀', // BRAILLE PATTERN BLANK: looks empty, counts as a character, survives most apps
  hangul: 'ㅤ', // HANGUL FILLER
  dot: '.',
  none: '',
} as const;
export type Filler = keyof typeof FILLERS;
export type HashtagMode = 'keep' | 'end' | 'remove';

export interface Options { filler: Filler; collapse: boolean; keepIndent: boolean; hashtags: HashtagMode }
export interface Result { text: string; filled: number; hashtags: string[] }

const TAG = /(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu;

export function formatCaption(input: string, o: Options): Result {
  let lines = input.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/[ \t ]+$/, ''));

  const tags: string[] = [];
  if (o.hashtags !== 'keep') {
    const seen = new Set<string>();
    lines = lines.flatMap((l) => {
      const found = l.match(TAG) ?? [];
      if (!found.length) return [l];
      for (const t of found) if (!seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); tags.push(t); }
      const rest = l.replace(TAG, '').replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,!?;:])/g, '$1').trim();
      return rest ? [rest] : []; // a line of only hashtags goes away entirely
    });
  }

  // Trim blank lines at both ends; optionally keep at most one blank line in a row.
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  if (o.collapse) lines = lines.filter((l, i) => l.trim() || (lines[i - 1] ?? '').trim());
  if (o.hashtags === 'end' && tags.length) lines.push('', tags.join(' '));

  const fill = FILLERS[o.filler];
  let filled = 0;
  const out = lines.map((l) => {
    if (!l.trim()) {
      if (!fill) return '';
      filled++;
      return fill;
    }
    return o.keepIndent ? l.replace(/^[ \t]+/, (m) => '⠀'.repeat(m.replace(/\t/g, '  ').length)) : l.trimStart();
  });
  return { text: out.join('\n'), filled, hashtags: tags };
}
