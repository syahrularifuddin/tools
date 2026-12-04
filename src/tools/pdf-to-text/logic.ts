// Rebuild readable lines and paragraphs from a PDF's text layer (pdf.js text items), then turn them
// into plain text, semantic HTML or word counts. Pure: no DOM, no pdf.js.

/** One positioned piece of text: baseline origin (x, y) in PDF points (y grows upwards), advance width, font size. */
export interface Item { str: string; x: number; y: number; w: number; size: number; eol: boolean }
export interface Line { text: string; y: number; size: number }
export interface Block { text: string; lines: string[]; size: number }

/** pdf.js TextItem -> Item. `transform` is [a, b, c, d, e, f]; the font size is the length of (c, d). */
export function toItem(raw: { str: string; transform: number[]; width: number; height: number; hasEOL: boolean }): Item {
  const [, , c, d, e, f] = raw.transform;
  return { str: raw.str, x: e, y: f, w: raw.width, size: Math.hypot(c, d) || raw.height || 0, eol: raw.hasEOL };
}

/**
 * Group items (in content order) into lines. A new line starts after an item marked as end-of-line or
 * when the baseline moves by more than half the font size. Inside a line, a space is inserted where
 * the horizontal gap is wider than ~15 % of the font size and neither side already has whitespace.
 */
export function groupLines(items: Item[]): Line[] {
  const lines: Line[] = [];
  let cur: { parts: string; y: number; size: number; end: number } | null = null;
  let breakNext = false;
  const flush = () => {
    if (cur) {
      const text = cur.parts.replace(/\s+/g, ' ').trim();
      if (text) lines.push({ text, y: cur.y, size: Math.round(cur.size * 10) / 10 });
    }
    cur = null;
  };
  for (const it of items) {
    const tol = Math.max(1, (it.size || cur?.size || 10) * 0.5);
    if (cur && (breakNext || Math.abs(it.y - cur.y) > tol)) flush();
    breakNext = it.eol;
    if (!it.str) continue;
    if (!cur) { cur = { parts: it.str, y: it.y, size: it.size, end: it.x + it.w }; continue; }
    const gap = it.x - cur.end;
    const spaced = /\s$/.test(cur.parts) || /^\s/.test(it.str);
    if (!spaced && gap > Math.max(it.size, cur.size) * 0.15) cur.parts += ' ';
    cur.parts += it.str;
    cur.end = it.x + it.w;
    cur.size = Math.max(cur.size, it.size);
  }
  flush();
  return lines;
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/** Join two lines of one paragraph: "exam-" + "ple" -> "example", else a space. */
function joinLine(a: string, b: string): string {
  if (/[a-z]-$/.test(a) && /^[a-z]/.test(b)) return a.slice(0, -1) + b;
  return `${a} ${b}`;
}

/**
 * Group lines into paragraphs. A paragraph ends where the vertical gap to the next line is clearly
 * larger than the usual line spacing (1.5 × the median gap, kept between 1.3 and 2.5 × the font size),
 * when the text jumps back up the page (a new column), or the font size changes by more than 15 %.
 */
export function paragraphs(lines: Line[]): Block[] {
  const gaps: number[] = [];
  for (let i = 1; i < lines.length; i++) {
    const g = lines[i - 1].y - lines[i].y;
    if (g > 0) gaps.push(g);
  }
  const usual = median(gaps);
  const out: Block[] = [];
  let cur: Block | null = null;
  lines.forEach((ln, i) => {
    const prev = lines[i - 1];
    let start = !cur || !prev;
    if (cur && prev) {
      const gap = prev.y - ln.y;
      const limit = Math.max(ln.size * 1.3, Math.min(usual * 1.5, ln.size * 2.5)); // a gap over 2.5 lines always breaks
      const sizeJump = Math.abs(ln.size - prev.size) > Math.max(prev.size, ln.size) * 0.15;
      start = gap <= 0 ? gap < -ln.size : gap > limit || sizeJump; // a jump upwards = new column/section
    }
    if (start || !cur) {
      cur = { text: ln.text, lines: [ln.text], size: ln.size };
      out.push(cur);
    } else {
      cur.text = joinLine(cur.text, ln.text);
      cur.lines.push(ln.text);
      cur.size = Math.max(cur.size, ln.size);
    }
  });
  return out;
}

/** A page as plain text: its lines as laid out, a blank line between paragraphs. */
export const pageText = (blocks: Block[]) => blocks.map((b) => b.lines.join('\n')).join('\n\n');

/** Join pages, optionally with "--- Page N ---" separators. */
export function joinPages(pages: { n: number; text: string }[], separators: boolean): string {
  if (!separators) return pages.map((p) => p.text).filter(Boolean).join('\n\n');
  return pages.map((p) => `--- Page ${p.n} ---\n${p.text}`.trimEnd()).join('\n\n');
}

/** The body font size: the size carrying the most characters. */
export function bodySize(blocks: Block[]): number {
  const weight = new Map<number, number>();
  for (const b of blocks) weight.set(b.size, (weight.get(b.size) ?? 0) + b.text.length);
  let best = 0, bestW = -1;
  for (const [s, w] of weight) if (w > bestW || (w === bestW && s < best)) { best = s; bestW = w; }
  return best;
}

/** Heading level for a block, from its size relative to the body size; 0 = paragraph. */
export function headingLevel(size: number, body: number, text: string): number {
  if (!(body > 0) || text.length > 140) return 0;
  const r = size / body;
  return r >= 1.6 ? 1 : r >= 1.3 ? 2 : r >= 1.12 ? 3 : 0;
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Semantic HTML (unsanitised string; the caller runs it through DOMPurify). One <section> per page.
 * `shift` moves heading levels down (1 = the biggest text becomes <h2>, for previews inside a page that owns the <h1>).
 */
export function toHtml(pages: { n: number; blocks: Block[] }[], headings = true, shift = 0): string {
  const body = bodySize(pages.flatMap((p) => p.blocks));
  return pages.filter((p) => p.blocks.length).map((p) => {
    const inner = p.blocks.map((b) => {
      const h = headings ? headingLevel(b.size, body, b.text) : 0;
      return h ? `<h${h + shift}>${escapeHtml(b.text)}</h${h + shift}>` : `<p>${escapeHtml(b.text)}</p>`;
    }).join('\n');
    return `<section aria-label="Page ${p.n}">\n${inner}\n</section>`;
  }).join('\n<hr>\n');
}

/** A standalone HTML document around sanitised body HTML. */
export function htmlDocument(title: string, body: string): string {
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escapeHtml(title)}</title>\n</head>\n<body>\n<article>\n${body}\n</article>\n</body>\n</html>\n`;
}
