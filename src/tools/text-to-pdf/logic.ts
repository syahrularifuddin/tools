// Plain text to PDF pages: paper sizes, word wrapping with a width-measuring callback, pagination.
// Also used by images-to-pdf (PAPER, paperSize).

/** Paper sizes in PDF points (1/72 inch), portrait. */
export const PAPER = {
  a4: { label: 'A4', size: [595.28, 841.89] },
  letter: { label: 'Letter', size: [612, 792] },
  a5: { label: 'A5', size: [419.53, 595.28] },
  legal: { label: 'Legal', size: [612, 1008] },
  a3: { label: 'A3', size: [841.89, 1190.55] },
} as const satisfies Record<string, { label: string; size: [number, number] }>;
export type PaperKey = keyof typeof PAPER;
export const asPaper = (v: string): PaperKey => (v in PAPER ? (v as PaperKey) : 'a4');

/** [width, height] of a paper in the given orientation. */
export function paperSize(key: PaperKey, orientation: 'portrait' | 'landscape'): [number, number] {
  const [w, h] = PAPER[key].size;
  return orientation === 'landscape' ? [h, w] : [w, h];
}

/**
 * Wrap text into lines no wider than `maxWidth`, as measured by `measure` (e.g. a font's width at
 * a size). Line breaks are kept, tabs become `tab` spaces, spaces inside a line are kept, words
 * longer than a line are split between characters. An empty text gives no lines.
 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number, tab = 4): string[] {
  if (!text) return [];
  const lines: string[] = [];
  const push = (l: string) => lines.push(l.replace(/ +$/, ''));
  for (const para of text.replace(/\r\n?/g, '\n').replace(/\t/g, ' '.repeat(tab)).split('\n')) {
    let line = '';
    for (const token of para.split(/( +)/)) {
      if (!token) continue;
      if (measure(line + token) <= maxWidth) { line += token; continue; }
      if (token.trim() === '') { push(line); line = ''; continue; } // spaces at a wrap point are dropped
      if (line) { push(line); line = ''; }
      // a word wider than the line: split it between characters
      for (const ch of token) {
        if (line && measure(line + ch) > maxWidth) { push(line); line = ''; }
        line += ch;
      }
    }
    push(line);
  }
  return lines;
}

/** How many lines fit between the margins: page height minus both margins, over the line height. At least 1. */
export function linesPerPage(pageHeight: number, margin: number, lineHeight: number): number {
  return Math.max(1, Math.floor((pageHeight - 2 * margin) / lineHeight));
}

/** Split lines into pages of `perPage` lines (at least one page, possibly empty). */
export function paginate(lines: string[], perPage: number): string[][] {
  const n = Math.max(1, Math.floor(perPage));
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += n) pages.push(lines.slice(i, i + n));
  return pages.length ? pages : [[]];
}

export function validate(o: { size: number; lineHeight: number; margin: number; page: [number, number] }): string | null {
  if (!(o.size >= 4 && o.size <= 72)) return 'Font size must be between 4 and 72 points.';
  if (!(o.lineHeight >= 1 && o.lineHeight <= 3)) return 'Line spacing must be between 1 and 3.';
  if (!(o.margin >= 0)) return 'Margin must be 0 or more.';
  if (o.page[0] - 2 * o.margin < o.size * 2 || o.page[1] - 2 * o.margin < o.size * o.lineHeight) return 'The margins leave no room for text on this page size.';
  return null;
}
