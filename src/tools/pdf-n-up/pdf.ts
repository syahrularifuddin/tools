// pdf-lib side of the layout tools (pdf-lib loads on first use). Every function takes a loaded PDFDocument
// (../pdf-organizer/pages loadPdf) and either changes it in place or returns a new one.
import type { PDFDocument, PDFPage } from '@cantoo/pdf-lib';
import { pdfLib } from '../pdf-organizer/pages';
import { bookletSheets, fitInto, nupLayout, placePage, resizePlan, shrinkBox, growBox, visualSize, visualToUser, type Box, type Sides } from './logic';

const boxOf = (p: PDFPage): Box => { const c = p.getCropBox(); return { x: c.x, y: c.y, w: c.width, h: c.height }; };
const rot = (p: PDFPage) => p.getRotation().angle;

function setBoxes(p: PDFPage, b: Box) {
  p.setMediaBox(b.x, b.y, b.w, b.h);
  p.setCropBox(b.x, b.y, b.w, b.h);
}

/** Copy title/author etc. of `src` onto a newly made document. */
function copyInfo(src: PDFDocument, out: PDFDocument) {
  const t = src.getTitle(), a = src.getAuthor(), s = src.getSubject();
  if (t) out.setTitle(t);
  if (a) out.setAuthor(a);
  if (s) out.setSubject(s);
}

/** Draw source pages (1-based, 0 = leave empty) into cells of new sheets, upright and centred. */
async function impose(src: PDFDocument, sheets: { size: [number, number]; cells: Box[]; pages: number[] }[], border: boolean): Promise<PDFDocument> {
  const { PDFDocument, degrees, rgb } = await pdfLib();
  const out = await PDFDocument.create({ updateMetadata: false });
  const srcPages = src.getPages();
  const embedded = await out.embedPages(srcPages, srcPages.map((p) => { const b = boxOf(p); return { left: b.x, bottom: b.y, right: b.x + b.w, top: b.y + b.h }; }));
  for (const sh of sheets) {
    const sheet = out.addPage(sh.size);
    sh.pages.forEach((n, i) => {
      const cell = sh.cells[i];
      if (!n || !cell) return;
      const p = srcPages[n - 1], b = boxOf(p), r = rot(p);
      const [vw, vh] = visualSize(b.w, b.h, r);
      const f = fitInto(cell.w, cell.h, vw, vh);
      const at = placePage(cell.x + f.x, cell.y + f.y, f.scale, b.w, b.h, r);
      sheet.drawPage(embedded[n - 1], { x: at.x, y: at.y, xScale: f.scale, yScale: f.scale, rotate: degrees(at.rotate) });
      if (border) sheet.drawRectangle({ x: cell.x + f.x, y: cell.y + f.y, width: vw * f.scale, height: vh * f.scale, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
    });
  }
  copyInfo(src, out);
  return out;
}

/** n pages per sheet of `paper` (orientation chosen to draw pages largest). */
export async function makeNup(src: PDFDocument, n: number, paper: [number, number], margin: number, gap: number, border: boolean): Promise<PDFDocument> {
  const first = src.getPage(0);
  const [vw, vh] = visualSize(first.getCropBox().width, first.getCropBox().height, rot(first));
  const lay = nupLayout(n, paper, vw, vh, margin, gap);
  const total = src.getPageCount();
  const sheets = [];
  for (let i = 0; i < total; i += n) sheets.push({ size: lay.sheet, cells: lay.cells, pages: Array.from({ length: n }, (_, k) => (i + k < total ? i + k + 1 : 0)) });
  return impose(src, sheets, border);
}

/** Saddle-stitch booklet: two pages side by side on landscape `paper`, in folding order. Print double-sided, flip on the short edge. */
export async function makeBooklet(src: PDFDocument, paper: [number, number], margin: number, border: boolean): Promise<PDFDocument> {
  // Always side by side on the landscape sheet, so the fold runs down the middle.
  const [a, b] = paper[0] <= paper[1] ? paper : [paper[1], paper[0]];
  const W = b, H = a;
  const cw = (W - 2 * margin) / 2, ch = H - 2 * margin;
  const cells: Box[] = [{ x: margin, y: margin, w: cw, h: ch }, { x: margin + cw, y: margin, w: cw, h: ch }];
  return impose(src, bookletSheets(src.getPageCount()).map((pair) => ({ size: [W, H] as [number, number], cells, pages: pair })), border);
}

/** Cut visual margins (points) off each page; `margins(i)` may return null to leave a page alone. Returns pages that could not be cropped. */
export function cropPages(doc: PDFDocument, margins: (i: number) => Sides | null): number[] {
  const bad: number[] = [];
  doc.getPages().forEach((p, i) => {
    const m = margins(i);
    if (!m) return;
    const b = shrinkBox(boxOf(p), visualToUser(m, rot(p)));
    if (b) setBoxes(p, b); else bad.push(i + 1);
  });
  return bad;
}

/** Add white space (visual margins, points) around every page. */
export function addMargins(doc: PDFDocument, m: Sides): void {
  for (const p of doc.getPages()) setBoxes(p, growBox(boxOf(p), visualToUser(m, rot(p))));
}

/** Scale every page onto `paper`, content and annotations fitted and centred. */
export async function resizePages(doc: PDFDocument, paper: [number, number], orient: 'auto' | 'portrait' | 'landscape'): Promise<void> {
  const { PDFArray, PDFDict, PDFName, PDFNumber } = await pdfLib();
  for (const p of doc.getPages()) {
    const b = boxOf(p);
    const { W, H, s, tx, ty } = resizePlan(b, rot(p), paper, orient);
    // Wraps apply innermost first: move the box origin to 0, scale, then centre.
    p.translateContent(-b.x, -b.y);
    p.scaleContent(s, s);
    p.translateContent(tx, ty);
    const annots = p.node.Annots();
    for (let i = 0; i < (annots?.size() ?? 0); i++) {
      const a = annots!.lookup(i);
      if (!(a instanceof PDFDict)) continue;
      for (const key of ['Rect', 'QuadPoints', 'Vertices', 'L', 'CL']) {
        const arr = a.lookup(PDFName.of(key));
        if (!(arr instanceof PDFArray)) continue;
        for (let k = 0; k < arr.size(); k++) {
          const v = arr.lookup(k);
          if (v instanceof PDFNumber) arr.set(k, PDFNumber.of(k % 2 ? s * (v.asNumber() - b.y) + ty : s * (v.asNumber() - b.x) + tx));
        }
      }
    }
    setBoxes(p, { x: 0, y: 0, w: W, h: H });
    for (const key of ['BleedBox', 'TrimBox', 'ArtBox']) p.node.delete(PDFName.of(key));
  }
}

/** Turn form fields into ordinary page content. Returns how many fields were flattened. */
export function flattenForm(doc: PDFDocument): number {
  const form = doc.getForm();
  const n = form.getFields().length;
  if (n) form.flatten();
  return n;
}
