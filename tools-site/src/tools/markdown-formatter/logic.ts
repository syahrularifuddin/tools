// A line-based Markdown formatter. It normalises style without changing what the document renders to:
// code (fenced and indented), HTML blocks and front matter pass through untouched.

export interface FmtOpts {
  bullet: '-' | '*' | '+';
  ordered: 'sequential' | 'ones';
  em: '_' | '*';
  strong: '**' | '__';
  fence: '```' | '~~~';
}

type Kind = 'blank' | 'heading' | 'hr' | 'fence' | 'list' | 'para' | 'quote' | 'html' | 'code' | 'front';

const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/;
const ATX_NOSPACE = /^( {0,3}#{2,6})(?=[^#\s])/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const HR = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const BULLET = /^( *)([-*+])(?:( {1,4})(.*))?$/;
const ORDERED = /^( *)(\d{1,9})([.)])(?:( {1,4})(.*))?$/;
const HTML_START = /^ {0,3}<(?:[a-zA-Z][\w-]*(?:[\s/>]|$)|\/[a-zA-Z]|!--|\?|![A-Z])/;
const FENCE = /^(\s*)(`{3,}|~{3,})(.*)$/;

// Spans that must not be touched by emphasis rewriting: code spans, link destinations, autolinks/HTML, bare URLs.
const PROTECT = /(`+)[\s\S]*?\1|\]\([^)]*\)|<[^>\n]+>|https?:\/\/\S+|www\.\S+/g;

function emphasis(text: string, o: FmtOpts): string {
  const fix = (s: string) => {
    if (o.strong === '**') s = s.replace(/(?<![\p{L}\p{N}_\\])__(?=[^\s_])(.+?)(?<=[^\s_\\])__(?![\p{L}\p{N}_])/gu, '**$1**');
    else s = s.replace(/(?<![\p{L}\p{N}*\\])\*\*(?=[^\s*])(.+?)(?<=[^\s*\\])\*\*(?![\p{L}\p{N}*])/gu, '__$1__');
    if (o.em === '*') s = s.replace(/(?<![\p{L}\p{N}_\\])_(?=[^\s_])(.+?)(?<=[^\s_\\])_(?![\p{L}\p{N}_])/gu, '*$1*');
    else s = s.replace(/(?<![\p{L}\p{N}*\\])\*(?=[^\s*])(.+?)(?<=[^\s*\\])\*(?![\p{L}\p{N}*])/gu, '_$1_');
    return s;
  };
  let out = '', last = 0;
  for (const m of text.matchAll(PROTECT)) {
    out += fix(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + fix(text.slice(last));
}

const indentOf = (l: string) => /^ */.exec(l)![0].length;
const blank = (l: string | undefined) => l === undefined || !l.trim();

export function formatMarkdown(src: string, o: FmtOpts): string {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let prev = 'blank' as Kind; // kind of the last non-blank line written
  let prevTop = true;       // ...and whether it was at the top level (not inside a list)
  let sawBlank = true;      // a blank line came since the last non-blank line
  let inList = false;
  let ol: { indent: number; start: number; next: number }[] = [];

  const emit = (line: string, kind: Kind, atTop = true) => {
    const fences = (k: Kind, t: boolean) => k === 'fence' && t;
    const needBlank = out.length > 0 && !sawBlank && (
      kind === 'heading' || prev === 'heading' || kind === 'hr' || prev === 'hr'
      || fences(kind, atTop) || fences(prev, prevTop)
      || (kind === 'list' && atTop && (prev === 'para' || prev === 'quote') && !inList));
    if (needBlank) out.push('');
    out.push(line);
    prev = kind; prevTop = atTop; sawBlank = false;
  };
  const endLists = () => { inList = false; ol = []; };

  let i = 0;
  // Front matter at the very top stays as it is.
  if (/^---\s*$/.test(lines[0] ?? '')) {
    const end = lines.findIndex((l, k) => k > 0 && /^(---|\.\.\.)\s*$/.test(l));
    if (end > 0) { for (; i <= end; i++) out.push(lines[i]); prev = 'front' as Kind; sawBlank = false; }
  }

  for (; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.replace(/[ \t]+$/, '');

    if (!line) { if (out.length && !sawBlank) out.push(''); sawBlank = true; continue; }

    const ind = indentOf(line);
    // Indented code: starts after a blank line, outside lists; kept byte for byte.
    if ((ind >= 4 || line.startsWith('\t')) && (sawBlank || prev === 'code') && !inList) {
      emit(raw, 'code');
      continue;
    }
    // Leaving a list: a top-level line that isn't a list item, after a blank line.
    if (inList && sawBlank && ind === 0 && !BULLET.test(line) && !ORDERED.test(line)) endLists();

    const f = FENCE.exec(line);
    if (f && (inList || f[1].length <= 3) && !(f[2][0] === '`' && f[3].includes('`'))) {
      const atTop = !inList || f[1].length === 0;
      if (atTop) endLists();
      const want = o.fence[0];
      // Keep backtick-containing info strings on ~~~ fences; make fences longer than any run inside.
      const ch = f[2][0] === '~' && f[3].includes('`') ? '~' : want;
      const body: string[] = [];
      let j = i + 1;
      let closed = false;
      for (; j < lines.length; j++) {
        const c = /^\s*(`{3,}|~{3,})\s*$/.exec(lines[j]);
        if (c && c[1][0] === f[2][0] && c[1].length >= f[2].length) { closed = true; break; }
        body.push(lines[j]);
      }
      const longest = Math.max(0, ...body.map((b) => Math.max(0, ...(b.match(ch === '`' ? /`{3,}/g : /~{3,}/g) ?? []).map((r) => r.length))));
      const fence = ch.repeat(Math.max(3, longest + 1));
      emit(f[1] + fence + f[3].trim(), 'fence', atTop);
      for (const b of body) out.push(b);
      if (closed) out.push(f[1] + fence);
      prev = 'fence' as Kind; prevTop = atTop; sawBlank = false;
      i = j;
      continue;
    }

    const h = ATX.exec(line.replace(ATX_NOSPACE, '$1 '));
    if (h) {
      endLists();
      const text = (h[2] ?? '').replace(/(^|[ \t]+)#+$/, '').trim();
      emit(`${h[1]}${text ? ` ${emphasis(text, o)}` : ''}`, 'heading');
      continue;
    }

    if (HR.test(line)) {
      endLists();
      emit('---', 'hr');
      continue;
    }

    const b = BULLET.exec(line);
    const n = b ? null : ORDERED.exec(line);
    if (b || n) {
      // An ordered item can only interrupt a paragraph when it starts at 1; otherwise it's paragraph text.
      const interrupts = sawBlank || prev !== 'para' || inList || !!b || (n && n[2] === '1');
      if (interrupts) {
        const atTop = b ? b[1].length === 0 : n && n[1].length === 0;
        const indent = (b ?? n)![1].length;
        let marker: string;
        if (b) {
          while (ol.length && ol[ol.length - 1].indent >= indent) ol.pop();
          marker = o.bullet;
        } else {
          while (ol.length && ol[ol.length - 1].indent > indent) ol.pop();
          const olTop = ol[ol.length - 1];
          let num: number;
          if (olTop && olTop.indent === indent) num = o.ordered === 'ones' ? olTop.start : olTop.next++;
          else { num = Number(n![2]); ol.push({ indent, start: num, next: num + 1 }); }
          marker = `${num}.`;
        }
        const content = (b ? b[4] : n && n[5]) ?? '';
        emit(`${' '.repeat(indent)}${marker}${content ? ` ${emphasis(content, o)}${hardBreak(raw, lines[i + 1])}` : ''}`, 'list', !!atTop);
        inList = true;
        continue;
      }
    }

    if (HTML_START.test(line) && (sawBlank || prev === 'heading' || prev === 'hr' || prev === 'fence')) {
      let j = i;
      emit(raw, 'html', !inList);
      while (!blank(lines[j + 1])) out.push(lines[++j]);
      i = j;
      continue;
    }

    if (/^ {0,3}>/.test(line)) {
      const next = lines[i + 1];
      emit(emphasis(line, o) + hardBreak(raw, next?.replace(/^ {0,3}> ?/, '')), 'quote', !inList);
      continue;
    }

    // Paragraph text. A single line underlined with === or --- becomes an ATX heading.
    const under = SETEXT.exec(lines[i + 1] ?? '');
    if (under && !inList && (sawBlank || prev !== 'para')) {
      endLists();
      emit(`${under[1][0] === '=' ? '#' : '##'} ${emphasis(line.trim(), o)}`, 'heading');
      i++;
      continue;
    }
    if (under && prev === 'para' && !sawBlank && !inList) {
      // Multi-line setext heading: leave it as written.
      emit(line, 'para');
      out.push(lines[++i].trim());
      prev = 'heading' as Kind;
      continue;
    }
    emit(emphasis(line, o) + hardBreak(raw, lines[i + 1]), 'para', !inList);
  }

  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.length ? `${out.join('\n')}\n` : '';
}

/** Two or more trailing spaces before another line is a hard line break: write it as a backslash instead. */
function hardBreak(raw: string, next: string | undefined): string {
  // Only when the next line continues the same paragraph; before a new block the spaces mean nothing.
  const continues = !blank(next) && !/^ {0,3}(?:[#>]|[-*+](?: |$)|\d+[.)](?: |$)|`{3}|~{3}|[-=_*][-=_* \t]*$)/.test(next!);
  return continues && /\S {2,}$/.test(raw) ? '\\' : '';
}
