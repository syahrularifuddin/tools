// Toolbar edits on a {text, start, end} model. Pure; loaded on the first toolbar click or shortcut.

export interface Sel { text: string; start: number; end: number }
export type Action = 'bold' | 'italic' | 'code' | 'link' | 'heading' | 'bullet' | 'numbered' | 'quote' | 'codeblock';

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
