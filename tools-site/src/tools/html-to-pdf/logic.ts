// Pure layout engine for HTML/Markdown/DOCX to PDF: blocks of styled text -> positioned items per page.
// Coordinates are PDF points measured from the TOP-left of the page (the renderer flips y).

export type FontKey = 'regular' | 'bold' | 'italic' | 'boldItalic' | 'mono';
export type Measure = (text: string, font: FontKey, size: number) => number;

export interface Run { text: string; bold?: boolean; italic?: boolean; code?: boolean }
export type TextStyle = 'p' | 'li' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
export type Block =
  | { type: 'text'; style: TextStyle; runs: Run[]; indent?: number; marker?: string; quote?: boolean }
  | { type: 'code'; text: string; indent?: number; quote?: boolean }
  | { type: 'hr' };

export interface LayoutOptions {
  pageWidth: number; pageHeight: number; margin: number;
  fontSize: number; lineHeight: number; pageNumbers: boolean;
}

export type Item =
  | { kind: 'text'; x: number; y: number; text: string; font: FontKey; size: number; muted?: boolean }
  | { kind: 'rect'; x: number; y: number; w: number; h: number }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number };

export interface Layout { pages: Item[][] }

export const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
export const mmToPt = (mm: number) => (mm * 72) / 25.4;

const HEADING_SCALE: Record<string, number> = { h1: 1.9, h2: 1.5, h3: 1.25, h4: 1.1, h5: 1, h6: 0.9 };

export function validate(o: { fontSize: number; margin: number; pageWidth: number; pageHeight: number }): string | null {
  if (!Number.isFinite(o.fontSize) || o.fontSize < 6 || o.fontSize > 36) return 'Font size must be between 6 and 36 pt.';
  if (!Number.isFinite(o.margin) || o.margin < 0) return 'Margins must be 0 or more.';
  if (o.pageWidth - 2 * o.margin < 72 || o.pageHeight - 2 * o.margin < 72) return 'Margins are too large for this page size.';
  return null;
}

/** Font for a run (code wins over bold/italic). */
export function fontOf(r: Run): FontKey {
  if (r.code) return 'mono';
  return r.bold ? (r.italic ? 'boldItalic' : 'bold') : r.italic ? 'italic' : 'regular';
}

interface Seg { text: string; font: FontKey; x: number }
type Line = Seg[];

/** Split one word that is wider than `max` into pieces that fit (at least one character each). */
function splitWord(word: string, font: FontKey, size: number, max: number, measure: Measure): string[] {
  const out: string[] = [];
  let cur = '';
  for (const ch of Array.from(word)) {
    if (cur && measure(cur + ch, font, size) > max) { out.push(cur); cur = ch; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * Wrap styled runs into lines no wider than `max`. Whitespace collapses to single spaces between
 * words; "\n" inside a run forces a line break. Words wider than a line are split by character.
 * Each segment's x is relative to the line start; adjacent segments of the same font are merged.
 */
export function wrapRuns(runs: Run[], size: number, max: number, measure: Measure): Line[] {
  const lines: Line[] = [];
  let line: Line = [];
  let width = 0;
  let space: FontKey | null = null; // a pending space (font of the run it came from)
  const push = (text: string, font: FontKey, w: number) => {
    const last = line[line.length - 1];
    if (last && last.font === font) last.text += text; else line.push({ text, font, x: width });
    width += w;
  };
  const flush = () => { lines.push(line); line = []; width = 0; space = null; };
  for (const r of runs) {
    const font = fontOf(r);
    for (const tok of r.text.split(/(\n|[ \t\r\f\v]+)/)) {
      if (!tok) continue;
      if (tok === '\n') { flush(); continue; }
      if (/^\s+$/.test(tok)) { if (line.length) space = font; continue; }
      const parts = measure(tok, font, size) > max ? splitWord(tok, font, size, max, measure) : [tok];
      for (const part of parts) {
        const w = measure(part, font, size);
        const sw = space ? measure(' ', space, size) : 0;
        if (line.length && width + sw + w > max) flush();
        else if (space && line.length) push(' ', space, sw);
        space = null;
        push(part, font, w);
      }
    }
  }
  if (line.length || !lines.length) lines.push(line);
  return lines;
}

/** Hard-wrap preformatted text: keep its lines and spaces, split lines wider than `max` by character. Tabs become 4 spaces. */
export function wrapCode(text: string, size: number, max: number, measure: Measure): string[] {
  const out: string[] = [];
  for (const raw of text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')) {
    const l = raw.replace(/\t/g, '    ');
    if (!l) { out.push(''); continue; }
    out.push(...(measure(l, 'mono', size) > max ? splitWord(l, 'mono', size, max, measure) : [l]));
  }
  return out;
}

interface Placed {
  lines: { segs: Seg[]; x: number; marker?: string; markerX?: number }[];
  size: number; lh: number; before: number; after: number;
  keepWithNext: boolean; quoteX: number | null; code: { x: number; w: number } | null; hr: boolean; bold: boolean;
}

/** Lay blocks out on pages. Headings never end a page (they move to the next page with the line after them). */
export function layout(blocks: Block[], o: LayoutOptions, measure: Measure): Layout {
  const left = o.margin;
  const contentW = o.pageWidth - 2 * o.margin;
  const step = o.fontSize * 1.6; // indent per list/quote level
  const bottom = o.pageHeight - o.margin - (o.pageNumbers ? o.fontSize * 1.6 : 0);

  const placed: Placed[] = blocks.map((b) => {
    if (b.type === 'hr') {
      return { lines: [{ segs: [], x: left }], size: o.fontSize, lh: o.fontSize, before: o.fontSize * 0.4, after: o.fontSize * 0.4, keepWithNext: false, quoteX: null, code: null, hr: true, bold: false };
    }
    const indent = b.indent ?? 0;
    const x = left + indent * step;
    const quoteX = b.quote ? left + (indent - 0.6) * step : null;
    if (b.type === 'code') {
      const size = o.fontSize * 0.9;
      const pad = size * 0.6;
      const lines = wrapCode(b.text, size, contentW - indent * step - 2 * pad, measure).map((t) => ({ segs: [{ text: t, font: 'mono' as FontKey, x: 0 }], x: x + pad }));
      return { lines, size, lh: size * 1.45, before: 0, after: o.fontSize * 0.7, keepWithNext: false, quoteX, code: { x, w: contentW - indent * step }, hr: false, bold: false };
    }
    const heading = b.style.startsWith('h');
    const size = heading ? o.fontSize * HEADING_SCALE[b.style] : o.fontSize;
    const runs = heading ? b.runs.map((r) => ({ ...r, bold: true })) : b.runs;
    const lines: Placed['lines'] = wrapRuns(runs, size, contentW - indent * step, measure).map((segs) => ({ segs, x }));
    if (b.marker && lines.length) {
      lines[0] = { ...lines[0], marker: b.marker, markerX: x - measure(b.marker, 'regular', size) - size * 0.45 };
    }
    return {
      lines, size, lh: size * (heading ? Math.min(o.lineHeight, 1.25) : o.lineHeight),
      before: heading ? size * 0.75 : 0,
      after: heading ? size * 0.3 : b.style === 'li' ? o.fontSize * 0.2 : o.fontSize * 0.65,
      keepWithNext: heading, quoteX, code: null, hr: false, bold: heading,
    };
  });

  const pages: Item[][] = [[]];
  let y = o.margin;
  const newPage = () => { pages.push([]); y = o.margin; };
  const atTop = () => y === o.margin;

  placed.forEach((p, bi) => {
    if (!atTop()) y += p.before;
    if (p.hr) {
      if (y + p.lh > bottom) newPage();
      const ly = y + p.lh / 2;
      pages[pages.length - 1].push({ kind: 'line', x1: left, y1: ly, x2: left + contentW, y2: ly, width: 0.75 });
      y += p.lh + p.after;
      return;
    }
    if (p.keepWithNext && !atTop()) {
      const next = placed[bi + 1];
      const need = p.lines.length * p.lh + p.after + (next ? next.before + next.lh : 0);
      if (y + need > bottom && need <= bottom - o.margin) newPage();
    }
    p.lines.forEach((l, li) => {
      if (y + p.lh > bottom && !atTop()) newPage();
      const page = pages[pages.length - 1];
      if (p.code) {
        const padTop = li === 0 ? p.size * 0.5 : 0;
        const padBottom = li === p.lines.length - 1 ? p.size * 0.5 : 0;
        page.push({ kind: 'rect', x: p.code.x, y: y, w: p.code.w, h: p.lh + padTop + padBottom });
        y += padTop;
      }
      if (p.quoteX !== null) page.push({ kind: 'line', x1: p.quoteX, y1: y, x2: p.quoteX, y2: y + p.lh, width: 2 });
      const base = y + (p.lh - p.size) / 2 + p.size * 0.8;
      if (l.marker) page.push({ kind: 'text', x: l.markerX!, y: base, text: l.marker, font: 'regular', size: p.size });
      for (const s of l.segs) page.push({ kind: 'text', x: l.x + s.x, y: base, text: s.text, font: s.font, size: p.size, ...(p.quoteX !== null ? { muted: true } : {}) });
      y += p.lh;
      if (p.code && li === p.lines.length - 1) y += p.size * 0.5;
    });
    y += p.after;
  });

  if (o.pageNumbers) {
    const size = Math.max(7, o.fontSize * 0.8);
    pages.forEach((page, i) => {
      const text = `${i + 1} / ${pages.length}`;
      page.push({ kind: 'text', x: (o.pageWidth - measure(text, 'regular', size)) / 2, y: o.pageHeight - o.margin - size * 0.2, text, font: 'regular', size, muted: true });
    });
  }
  return { pages };
}

// ---- WinAnsi: the only characters the 14 standard PDF fonts can encode ----
// Written with code points (not string escapes) so the source stays plain ASCII.

/** Code points 0x80-0x9F of WinAnsi map to these Unicode characters. */
const WIN_ANSI_EXTRA = new Set([0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x017d,
  0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178]);
const ch = (...cps: number[]) => String.fromCodePoint(...cps);
/** Look-alikes: dashes, minus, primes, arrows, comparison signs, bullets, check marks; invisible ones vanish. */
const MAP = new Map<number, string>([
  [0x2010, '-'], [0x2011, '-'], [0x2012, '-'], [0x2015, ch(0x2014)], [0x2212, '-'], [0x2032, "'"], [0x2033, '"'],
  [0x2044, '/'], [0x2190, '<-'], [0x2192, '->'], [0x2194, '<->'], [0x21d2, '=>'], [0x2264, '<='], [0x2265, '>='],
  [0x2260, '!='], [0x2248, '~'], [0x2023, ch(0x2022)], [0x25cf, ch(0x2022)], [0x25e6, ch(0xb7)], [0x2043, '-'],
  [0x2713, 'v'], [0x2714, 'v'], [0x2717, 'x'], [0x2718, 'x'], [0x201b, "'"], [0x201f, '"'], [0x09, '    '], [0x0d, ''],
  [0xad, ''], [0x200b, ''], [0x200c, ''], [0x200d, ''], [0x2060, ''], [0xfeff, ''],
]);
const isOddSpace = (c: number) => (c >= 0x2000 && c <= 0x200a) || c === 0x202f || c === 0x205f || c === 0x3000;
const isCombining = (c: number) => c >= 0x300 && c <= 0x36f;

export function isWinAnsi(s: string): boolean {
  const c = s.codePointAt(0)!;
  return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || c === 10 || WIN_ANSI_EXTRA.has(c);
}

/**
 * Make text encodable by the standard fonts: NFC, map look-alikes (dashes, arrows, odd spaces),
 * strip accents that have no precomposed WinAnsi form (o with double acute -> o), and replace the rest with "?".
 * Returns the count of characters replaced with "?".
 */
export function toWinAnsi(text: string): { text: string; replaced: number } {
  let out = '';
  let replaced = 0;
  for (const c of Array.from(text.normalize('NFC'))) {
    const cp = c.codePointAt(0)!;
    if (isWinAnsi(c)) { out += c; continue; }
    const mapped = MAP.get(cp);
    if (mapped !== undefined) { out += mapped; continue; }
    if (isOddSpace(cp)) { out += ' '; continue; }
    const base = Array.from(c.normalize('NFKD')).filter((x) => !isCombining(x.codePointAt(0)!)).join('');
    if (base && Array.from(base).every(isWinAnsi)) { out += base; continue; }
    out += '?';
    replaced++;
  }
  return { text: out, replaced };
}

/** Apply toWinAnsi to every block; returns the new blocks and the total number of "?" replacements. */
export function sanitizeBlocks(blocks: Block[]): { blocks: Block[]; replaced: number } {
  let replaced = 0;
  const fix = (t: string) => { const r = toWinAnsi(t); replaced += r.replaced; return r.text; };
  const out = blocks.map((b): Block => {
    if (b.type === 'hr') return b;
    if (b.type === 'code') return { ...b, text: fix(b.text) };
    return { ...b, marker: b.marker && fix(b.marker), runs: b.runs.map((r) => ({ ...r, text: fix(r.text) })) };
  });
  return { blocks: out, replaced };
}

/** "notes.md" -> "notes.pdf"; no name -> "document.pdf". */
export function pdfName(fileName: string | null | undefined): string {
  const base = (fileName ?? '').replace(/\.[^./\\]+$/, '').trim();
  return `${base || 'document'}.pdf`;
}

/** Plain text of the first heading (or first text block), for the PDF title. */
export function firstLine(blocks: Block[]): string {
  const b = blocks.find((x) => x.type === 'text' && x.style.startsWith('h')) ?? blocks.find((x) => x.type === 'text');
  return b && b.type === 'text' ? b.runs.map((r) => r.text).join('').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
}
