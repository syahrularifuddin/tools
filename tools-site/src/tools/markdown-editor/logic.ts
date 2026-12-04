// Pure helpers for the Markdown editor: counts, toolbar edits on a {text, start, end} model, file names, HTML wrapper.

export interface Sel { text: string; start: number; end: number }
export type Action = 'bold' | 'italic' | 'code' | 'link' | 'heading' | 'bullet' | 'numbered' | 'quote' | 'codeblock';

const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function textStats(md: string): { words: number; chars: number; minutes: number } {
  // Link targets are not words people read.
  const words = md.replace(/\]\([^)]*\)/g, ']').match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu)?.length ?? 0;
  let chars = 0;
  for (const _ of seg.segment(md)) chars++;
  return { words, chars, minutes: words ? Math.max(1, Math.round(words / 230)) : 0 };
}

function wrap(s: Sel, mark: string, placeholder: string): Sel {
  const { text, start, end } = s;
  const before = text.slice(0, start), sel = text.slice(start, end), after = text.slice(end);
  const n = mark.length;
  if (before.endsWith(mark) && after.startsWith(mark)) {
    return { text: before.slice(0, -n) + sel + after.slice(n), start: start - n, end: end - n };
  }
  if (sel.length >= 2 * n && sel.startsWith(mark) && sel.endsWith(mark)) {
    const inner = sel.slice(n, -n);
    return { text: before + inner + after, start, end: start + inner.length };
  }
  const inner = sel || placeholder;
  return { text: before + mark + inner + mark + after, start: start + n, end: start + n + inner.length };
}

function link(s: Sel): Sel {
  const { text, start, end } = s;
  const before = text.slice(0, start), sel = text.slice(start, end), after = text.slice(end);
  if (/^https?:\/\/\S+$/.test(sel)) {
    return { text: `${before}[link text](${sel})${after}`, start: start + 1, end: start + 10 };
  }
  const label = sel || 'link text';
  const at = start + label.length + 3;
  return { text: `${before}[${label}](url)${after}`, start: at, end: at + 3 };
}

/** The whole lines touched by the selection. */
function lineRange(s: Sel): [number, number] {
  const from = s.text.lastIndexOf('\n', s.start - 1) + 1;
  // A selection that ends right after a newline doesn't include the next line.
  const stop = s.end > s.start && s.text[s.end - 1] === '\n' ? s.end - 1 : s.end;
  const nl = s.text.indexOf('\n', stop);
  return [from, nl === -1 ? s.text.length : nl];
}

function prefixLines(s: Sel, re: RegExp, prefix: (i: number) => string, on = re): Sel {
  const [from, to] = lineRange(s);
  const lines = s.text.slice(from, to).split('\n');
  const all = lines.every((l) => on.test(l));
  const block = lines.map((l, i) => (all ? l.replace(re, '') : prefix(i) + l.replace(re, ''))).join('\n');
  return { text: s.text.slice(0, from) + block + s.text.slice(to), start: from, end: from + block.length };
}

function codeBlock(s: Sel): Sel {
  const [from, to] = lineRange(s);
  const body = s.text.slice(from, to) || 'code';
  const text = `${s.text.slice(0, from)}\`\`\`\n${body}\n\`\`\`${s.text.slice(to)}`;
  return { text, start: from + 4, end: from + 4 + body.length };
}

export function applyAction(s: Sel, a: Action): Sel {
  switch (a) {
    case 'bold': return wrap(s, '**', 'bold text');
    case 'italic': return wrap(s, '_', 'italic text');
    case 'code': return wrap(s, '`', 'code');
    case 'link': return link(s);
    case 'heading': return prefixLines(s, /^#{1,6}[ \t]+/, () => '## ', /^##[ \t]+/);
    case 'bullet': return prefixLines(s, /^[ \t]*[-*+][ \t]+/, () => '- ');
    case 'numbered': return prefixLines(s, /^[ \t]*\d+[.)][ \t]+/, (i) => `${i + 1}. `);
    case 'quote': return prefixLines(s, /^>[ \t]?/, () => '> ');
    case 'codeblock': return codeBlock(s);
  }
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

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** A standalone HTML file around an already sanitised body. */
export function htmlDocument(body: string, title: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title || 'Document')}</title>
<style>
body { max-width: 46rem; margin: 2rem auto; padding: 0 1rem; font: 16px/1.6 system-ui, sans-serif; }
pre { overflow: auto; padding: 1rem; background: #f5f6f8; border-radius: 6px; }
code { font-family: ui-monospace, Menlo, Consolas, monospace; }
table { border-collapse: collapse; }
th, td { border: 1px solid #c4c8ce; padding: .3rem .6rem; }
blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid #c4c8ce; color: #565c66; }
img { max-width: 100%; }
</style>
</head>
<body>
${body.trim()}
</body>
</html>
`;
}

export const MAX_CHARS = 2_000_000;

/** For display inside the page, which has its own h1: h1 -> h2 ... h5/h6 -> h6. Runs on sanitised HTML. */
export function demoteHeadings(html: string): string {
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/gi, (_, slash: string, n: string) => `<${slash}h${Math.min(6, Number(n) + 1)}`);
}
