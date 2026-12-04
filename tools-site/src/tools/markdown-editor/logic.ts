// Pure helpers for the Markdown editor: counts and file names. Toolbar edits are in ./actions and the
// standalone HTML wrapper in ./document; both load on first use.

const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function textStats(md: string): { words: number; chars: number; minutes: number } {
  // Link targets are not words people read.
  const words = md.replace(/\]\([^)]*\)/g, ']').match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu)?.length ?? 0;
  let chars = 0;
  for (const _ of seg.segment(md)) chars++;
  return { words, chars, minutes: words ? Math.max(1, Math.round(words / 230)) : 0 };
}

/** Text of the first heading (ATX), without inline markup. */
export function firstHeading(md: string): string {
  const m = /^ {0,3}#{1,6}[ \t]+(.+?)[ \t#]*$/m.exec(md);
  return m ? m[1].replace(/[*_`[\]]|\]\([^)]*\)/g, '').trim() : '';
}

/** "My Notes!" -> "my-notes"; empty -> "document". */
export function fileStem(md: string): string {
  return firstHeading(md).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'document';
}

export const MAX_CHARS = 2_000_000;

/** For display inside the page, which has its own h1: h1 -> h2 ... h5/h6 -> h6. Runs on sanitised HTML. */
export function demoteHeadings(html: string): string {
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/gi, (_, slash: string, n: string) => `<${slash}h${Math.min(6, Number(n) + 1)}`);
}
