// Draws the document as an A4 PDF with pdf-lib. Loaded with import() only when the user downloads.
// Standard fonts only (Helvetica): nothing is fetched or embedded; characters outside WinAnsi become "?".
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from '@cantoo/pdf-lib';

export interface DocView {
  title: string;
  number: string;
  meta: [string, string][];
  parties: { label: string; text: string }[];
  columns: { label: string; right: boolean }[];
  rows: string[][];
  totals: { label: string; value: string; strong?: boolean }[];
  notes: string;
}

const W = 595.28, H = 841.89, M = 48;
const ink = rgb(0.12, 0.14, 0.16), grey = rgb(0.38, 0.4, 0.44), rule = rgb(0.8, 0.82, 0.85);

export async function makePdf(v: DocView, logoPng?: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ok = new Set(font.getCharacterSet());
  const clean = (s: string) => [...s.replace(/[ -​  ]/g, ' ').replace(/\t/g, ' ')]
    .map((c) => (ok.has(c.codePointAt(0)!) ? c : '?')).join('');
  doc.setTitle(clean(`${v.title} ${v.number}`.trim()));
  doc.setCreator('Halo Tools');
  doc.setProducer('Halo Tools');

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const text = (s: string, x: number, yy: number, size = 10, f: PDFFont = font, color = ink) =>
    page.drawText(clean(s), { x, y: yy, size, font: f, color });
  const right = (s: string, xr: number, yy: number, size = 10, f: PDFFont = font, color = ink) =>
    text(s, xr - f.widthOfTextAtSize(clean(s), size), yy, size, f, color);
  const line = (x1: number, x2: number, yy: number, thickness = 0.6) =>
    page.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness, color: rule });

  /** Word-wrap to a width; long words are broken by character. */
  const wrap = (s: string, width: number, size = 10, f: PDFFont = font): string[] => {
    const out: string[] = [];
    for (const para of clean(s).split(/\r?\n/)) {
      let cur = '';
      for (const word of para.split(/ +/)) {
        const next = cur ? `${cur} ${word}` : word;
        if (f.widthOfTextAtSize(next, size) <= width) { cur = next; continue; }
        if (cur) out.push(cur);
        cur = '';
        for (const ch of word) {
          if (f.widthOfTextAtSize(cur + ch, size) > width && cur) { out.push(cur); cur = ''; }
          cur += ch;
        }
      }
      out.push(cur);
    }
    return out;
  };
  const newPage = () => { page = doc.addPage([W, H]); y = H - M; };
  const need = (h: number, after?: () => void) => { if (y - h < M + 16) { newPage(); after?.(); } };

  // Header: logo left, title and details right.
  let top = y;
  if (logoPng) {
    const img = await doc.embedPng(logoPng);
    const s = Math.min(160 / img.width, 56 / img.height, 1);
    page.drawImage(img, { x: M, y: y - img.height * s, width: img.width * s, height: img.height * s });
    top = y - img.height * s - 16;
  }
  right(v.title, W - M, y - 20, 22, bold);
  let ry = y - 40;
  if (v.number) { right(v.number, W - M, ry, 11, bold); ry -= 16; }
  for (const [k, val] of v.meta) {
    const vw = font.widthOfTextAtSize(clean(val), 10);
    right(val, W - M, ry);
    right(k, W - M - vw - 10, ry, 10, font, grey);
    ry -= 14;
  }
  y = Math.min(top, ry - 10);

  // Parties side by side.
  const colW = (W - 2 * M - 24) / 2;
  let lowest = y;
  v.parties.forEach((p, i) => {
    const x = M + i * (colW + 24);
    text(p.label.toUpperCase(), x, y - 10, 8, bold, grey);
    wrap(p.text, colW).forEach((l, j) => text(l, x, y - 26 - j * 13));
    lowest = Math.min(lowest, y - 26 - (wrap(p.text, colW).length - 1) * 13);
  });
  y = lowest - 28;

  // Items table. The first column takes what the number columns leave.
  const numW = [56, 96, 100].slice(0, v.columns.length - 1);
  const xs: number[] = [];
  let edge = W - M;
  for (let i = v.columns.length - 1; i >= 1; i--) { xs[i] = edge; edge -= numW[i - 1] ?? 96; }
  const descW = edge - M - 12;
  const header = () => {
    v.columns.forEach((c, i) => (i === 0 ? text(c.label, M, y, 9, bold, grey) : right(c.label, xs[i], y, 9, bold, grey)));
    y -= 8; line(M, W - M, y); y -= 16;
  };
  header();
  for (const row of v.rows) {
    const desc = wrap(row[0], descW);
    need(desc.length * 13 + 6, header);
    desc.forEach((l, j) => text(l, M, y - j * 13));
    row.slice(1).forEach((cell, i) => right(cell, xs[i + 1], y));
    y -= desc.length * 13 + 6;
  }
  line(M, W - M, y + 8);
  y -= 10;

  // Totals block on the right.
  const tl = W - M - 230;
  for (const t of v.totals) {
    need(22);
    if (t.strong) { line(tl, W - M, y + 12, 1); y -= 4; }
    text(t.label, tl, y, t.strong ? 11 : 10, t.strong ? bold : font, t.strong ? ink : grey);
    right(t.value, W - M, y, t.strong ? 12 : 10, t.strong ? bold : font);
    y -= t.strong ? 20 : 16;
  }

  if (v.notes.trim()) {
    y -= 16;
    need(30);
    text('NOTES', M, y, 8, bold, grey);
    y -= 15;
    for (const l of wrap(v.notes, W - 2 * M)) { need(13); text(l, M, y); y -= 13; }
  }

  const pages = doc.getPages();
  if (pages.length > 1) pages.forEach((p, i) => {
    const s = `Page ${i + 1} of ${pages.length}`;
    p.drawText(s, { x: W - M - font.widthOfTextAtSize(s, 8), y: M - 20, size: 8, font, color: grey });
  });
  return doc.save();
}
