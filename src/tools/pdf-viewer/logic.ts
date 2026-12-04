// Pure helpers shared by the PDF tools (page ranges, zoom, sizes). Import from here.

export type RangeResult = { pages: number[]; error: null } | { pages: null; error: string };

/**
 * Parse a page selection like "1-3, 5, 8-" against a document of `total` pages.
 * Empty or "all" means every page. Open ends: "-4" (1..4), "7-" (7..end). Reversed ranges ("5-2")
 * run backwards. "odd" / "even" are accepted. Duplicates are kept once, in first-seen order.
 */
export function parsePageRange(input: string, total: number): RangeResult {
  if (!Number.isInteger(total) || total < 1) return { pages: null, error: 'The document has no pages.' };
  const text = input.trim().toLowerCase();
  if (!text || text === 'all') return { pages: Array.from({ length: total }, (_, i) => i + 1), error: null };
  const out: number[] = [];
  const seen = new Set<number>();
  const add = (n: number) => { if (!seen.has(n)) { seen.add(n); out.push(n); } };
  for (const raw of text.split(/[,;]+/)) {
    const part = raw.replace(/\s+/g, '');
    if (!part) continue;
    if (part === 'odd' || part === 'even') {
      for (let i = part === 'odd' ? 1 : 2; i <= total; i += 2) add(i);
      continue;
    }
    if (part === 'all') { for (let i = 1; i <= total; i++) add(i); continue; }
    const m = /^(\d*)(?:([-–])(\d*))?$/.exec(part);
    if (!m || (!m[1] && !m[3])) return { pages: null, error: `"${raw.trim()}" is not a page or range. Use e.g. 1-3, 5, 8-.` };
    const a = m[1] ? Number(m[1]) : 1;
    const b = m[2] ? (m[3] ? Number(m[3]) : total) : a;
    for (const n of [a, b]) {
      if (n < 1 || n > total) return { pages: null, error: `Page ${n} does not exist; this PDF has ${total} page${total === 1 ? '' : 's'}.` };
    }
    const step = a <= b ? 1 : -1;
    for (let i = a; i !== b + step; i += step) add(i);
  }
  if (!out.length) return { pages: null, error: 'Choose at least one page.' };
  return { pages: out, error: null };
}

/** Zoom presets for viewers, as fractions of 100 %. */
export const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];

/** Next zoom step up (dir 1) or down (dir -1) from the current zoom. */
export function stepZoom(current: number, dir: 1 | -1): number {
  if (dir > 0) return ZOOM_STEPS.find((z) => z > current + 1e-6) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  return [...ZOOM_STEPS].reverse().find((z) => z < current - 1e-6) ?? ZOOM_STEPS[0];
}

/** Scale that fits a page of (w × h) points into a box of (bw × bh) pixels: 'width' or 'page'. */
export function fitScale(w: number, h: number, bw: number, bh: number, mode: 'width' | 'page'): number {
  if (!(w > 0 && h > 0 && bw > 0)) return 1;
  const sw = bw / w;
  if (mode === 'width' || !(bh > 0)) return sw;
  return Math.min(sw, bh / h);
}

/** Render scale for a DPI (PDF user space is 72 units per inch). */
export const dpiScale = (dpi: number) => dpi / 72;

/** Pixel size of a page of (w × h) points rendered at `dpi`. */
export function pixelSize(w: number, h: number, dpi: number): { width: number; height: number } {
  const s = dpiScale(dpi);
  return { width: Math.max(1, Math.floor(w * s)), height: Math.max(1, Math.floor(h * s)) };
}

/** "document.pdf" + page 3 of 12 + "png" -> "document-page-03.png" (zero-padded to the page count). */
export function pageFileName(pdfName: string, page: number, total: number, ext: string): string {
  const base = pdfName.replace(/\.pdf$/i, '') || 'document';
  const width = String(Math.max(1, total)).length;
  return `${base}-page-${String(page).padStart(width, '0')}.${ext}`;
}

/** A pdf.js text item, reduced to what search needs. */
export interface TextPiece { str: string; hasEOL?: boolean }

/**
 * Join a page's text items into one searchable string. `starts[i]` is where item i begins.
 * Items are joined with nothing, except a line break after items marked hasEOL.
 */
export function joinTextItems(items: TextPiece[]): { text: string; starts: number[] } {
  let text = '';
  const starts: number[] = [];
  for (const it of items) {
    starts.push(text.length);
    text += it.str + (it.hasEOL ? '\n' : '');
  }
  return { text, starts };
}

export interface Match { page: number; start: number; end: number }

/** Lower case that keeps every offset: a character whose lower case is longer (İ -> i̇) stays as it is. */
function fold(s: string): string {
  const l = s.toLowerCase();
  return l.length === s.length ? l : Array.from(s, (c) => { const x = c.toLowerCase(); return x.length === c.length ? x : c; }).join('');
}

/** Case-insensitive plain-text search over page texts (pages are 1-based in the result). Capped at `limit`. */
export function findMatches(pages: string[], query: string, limit = 5000): Match[] {
  const q = fold(query.trim());
  const out: Match[] = [];
  if (!q) return out;
  pages.forEach((t, i) => {
    const hay = fold(t);
    for (let at = hay.indexOf(q); at !== -1 && out.length < limit; at = hay.indexOf(q, at + q.length)) {
      out.push({ page: i + 1, start: at, end: at + q.length });
    }
  });
  return out;
}

/** Which part of each item a match [start, end) covers: item index and the covered fraction [from, to] of its characters. */
export function matchSpans(items: TextPiece[], starts: number[], start: number, end: number): { item: number; from: number; to: number }[] {
  const spans: { item: number; from: number; to: number }[] = [];
  items.forEach((it, i) => {
    const a = starts[i], b = a + it.str.length;
    if (!it.str.length || b <= start || a >= end) return;
    spans.push({ item: i, from: (Math.max(a, start) - a) / it.str.length, to: (Math.min(b, end) - a) / it.str.length });
  });
  return spans;
}
