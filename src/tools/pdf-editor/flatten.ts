// Writes the editor's work into a PDF with pdf-lib (loaded on first use): fills form fields, applies
// the page list with B13's buildFromPlan, draws every object into the page content (flattened),
// and stamps the studio's watermark with B13's applyStamps.
import type { PDFFont, PDFImage, PDFPage } from '@cantoo/pdf-lib';
import { pdfLib, blobBytes } from '../pdf-compress/pdflib';
import { buildFromPlan, loadPdf, savePdf } from '../pdf-organizer/pages';
import { addRotation } from '../pdf-organizer/logic';
import { applyStamps } from '../pdf-watermark/stamp';
import { hexToRgb01, mmToPt, pageVars, toWinAnsi, type Stamp } from '../pdf-watermark/logic';
import {
  ASCENT, HIGHLIGHT_ALPHA, LINE_HEIGHT, NOTE_PAD, arrowHead, fieldEdits, isIdentity, linesOf, pathOf, penPoints, toPlan, userMatrix,
  type Doc, type FieldInfo, type FieldValue, type Font, type Obj,
} from './logic';

/** An image or signature kept in memory while editing. PNG unless `jpeg`. */
export interface StoredImage { blob: Blob; w: number; h: number; jpeg: boolean }

type Lib = Awaited<ReturnType<typeof pdfLib>>;

/** The form fields of a PDF, for the form panel. */
export async function readFields(bytes: Uint8Array, password: string): Promise<FieldInfo[]> {
  const L = await pdfLib();
  const doc = await loadPdf(bytes, password);
  if (!doc.catalog.has(L.PDFName.of('AcroForm'))) return [];
  const out: FieldInfo[] = [];
  for (const f of doc.getForm().getFields()) {
    try {
      const base = { name: f.getName(), readOnly: f.isReadOnly(), options: [] as string[], multiline: false };
      if (f instanceof L.PDFTextField) out.push({ ...base, kind: 'text', value: f.getText() ?? '', multiline: f.isMultiline(), maxLength: f.getMaxLength() });
      else if (f instanceof L.PDFCheckBox) out.push({ ...base, kind: 'check', value: f.isChecked() });
      else if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) out.push({ ...base, kind: 'choice', value: f.getSelected()[0] ?? '', options: f.getOptions() });
      else if (f instanceof L.PDFRadioGroup) out.push({ ...base, kind: 'radio', value: f.getSelected() ?? '', options: f.getOptions() });
    } catch { /* a damaged field is left out */ }
  }
  return out;
}

export interface BuildInput {
  bytes: Uint8Array; password: string; total: number;
  doc: Doc; images: Record<number, StoredImage>;
  fields: FieldInfo[]; values: Record<string, FieldValue>; flattenForm: boolean;
  stamp: Stamp | null;
}
export interface BuildResult { bytes: Uint8Array; pages: number; replaced: number; filled: number; failed: string[] }

const PDF_FONTS: Record<Font, string> = { helvetica: 'Helvetica', times: 'Times-Roman', courier: 'Courier' };

export async function buildPdf(i: BuildInput): Promise<BuildResult> {
  const L = await pdfLib();
  const src = await loadPdf(i.bytes, i.password);
  const same = isIdentity(i.doc.pages, i.total);
  let replaced = 0;
  const failed: string[] = [];

  // Form fields first: copied pages keep the values' appearance, not the fields themselves.
  const edits = fieldEdits(i.fields, i.values);
  if (i.fields.length && (edits.length || i.flattenForm || !same)) {
    const form = src.getForm();
    for (const e of edits) {
      try {
        if (e.kind === 'check') { const c = form.getCheckBox(e.name); if (e.value) c.check(); else c.uncheck(); }
        else if (e.kind === 'text') {
          const t = String(e.value).split('\n').map((l) => { const w = toWinAnsi(l); replaced += w.replaced; return w.text; }).join('\n');
          form.getTextField(e.name).setText(t || undefined);
        } else if (e.kind === 'radio') form.getRadioGroup(e.name).select(String(e.value));
        else {
          const f = form.getField(e.name);
          if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList) { if (e.value) f.select(String(e.value)); else f.clear(); }
        }
      } catch { failed.push(e.name); }
    }
    if (i.flattenForm) form.flatten();
    else if (!same) form.updateFieldAppearances();
  }

  const out = same ? src : await buildFromPlan([src], toPlan(i.doc.pages));
  const fonts = new Map<Font, PDFFont>();
  const embedded = new Map<number, PDFImage>();
  const font = async (f: Font) => {
    let x = fonts.get(f);
    if (!x) { x = await out.embedFont(PDF_FONTS[f]); fonts.set(f, x); }
    return x;
  };
  const image = async (id: number) => {
    let x = embedded.get(id);
    const im = i.images[id];
    if (!x && im) { const b = await blobBytes(im.blob); x = im.jpeg ? await out.embedJpg(b) : await out.embedPng(b); embedded.set(id, x); }
    return x;
  };

  const pages = out.getPages();
  for (const [k, p] of i.doc.pages.entries()) {
    const objs = i.doc.objs.filter((o) => o.page === p.id);
    if (!objs.length) continue;
    const page = pages[k];
    const crop = page.getCropBox();
    const r0 = addRotation(page.getRotation().angle, -p.rotate);
    const H = r0 % 180 ? crop.width : crop.height;
    page.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(...userMatrix(crop, r0)));
    for (const o of objs) replaced += await drawObj(L, page, o, H, font, image);
    page.pushOperators(L.popGraphicsState());
  }

  if (i.stamp) {
    const n = out.getPageCount();
    replaced += await applyStamps(out, Array.from({ length: n }, (_, k) => k + 1), [i.stamp], mmToPt(12), (k) => pageVars(k, n, 1));
  }
  return { bytes: await savePdf(out), pages: out.getPageCount(), replaced, filled: edits.length - failed.length, failed };
}

/** Draw one object in "displayed, y up" space (the matrix pushed above maps it into the page). Returns replaced characters. */
async function drawObj(
  L: Lib, page: PDFPage, o: Obj, H: number,
  font: (f: Font) => Promise<PDFFont>, image: (id: number) => Promise<PDFImage | undefined>,
): Promise<number> {
  const col = (hex: string) => { const v = hexToRgb01(hex) ?? { r: 0, g: 0, b: 0 }; return L.rgb(v.r, v.g, v.b); };
  const y = H - o.y - o.h; // bottom of the box
  const color = col(o.color);
  switch (o.kind) {
    case 'rect':
      page.drawRectangle({ x: o.x, y, width: o.w, height: o.h, borderColor: color, borderWidth: o.width });
      return 0;
    case 'whiteout':
      page.drawRectangle({ x: o.x, y, width: o.w, height: o.h, color: L.rgb(1, 1, 1) });
      return 0;
    case 'highlight':
      page.drawRectangle({ x: o.x, y, width: o.w, height: o.h, color, opacity: HIGHLIGHT_ALPHA, blendMode: L.BlendMode.Multiply });
      return 0;
    case 'underline': case 'strike': {
      const ly = o.kind === 'strike' ? H - o.y - o.h / 2 : y + o.width / 2;
      page.drawLine({ start: { x: o.x, y: ly }, end: { x: o.x + o.w, y: ly }, thickness: o.width, color });
      return 0;
    }
    case 'ellipse':
      page.drawEllipse({ x: o.x + o.w / 2, y: y + o.h / 2, xScale: o.w / 2, yScale: o.h / 2, borderColor: color, borderWidth: o.width });
      return 0;
    case 'line': case 'arrow':
      page.drawLine({ start: { x: o.x, y: H - o.y }, end: { x: o.x + o.w, y: H - o.y - o.h }, thickness: o.width, color, lineCap: L.LineCapStyle.Round });
      if (o.kind === 'arrow') page.drawSvgPath(`${pathOf(arrowHead(o.x, o.y, o.x + o.w, o.y + o.h, o.width))} Z`, { x: 0, y: H, color });
      return 0;
    case 'pen':
      page.drawSvgPath(pathOf(penPoints(o)), { x: 0, y: H, borderColor: color, borderWidth: o.width, borderLineCap: L.LineCapStyle.Round });
      return 0;
    case 'image': case 'signature': {
      const img = o.img === undefined ? undefined : await image(o.img);
      if (img) page.drawImage(img, { x: o.x, y, width: o.w, height: o.h });
      return 0;
    }
    case 'note': case 'text': {
      const f = await font(o.font ?? 'helvetica');
      const size = o.size ?? 12;
      const measure = (s: string, sz: number) => f.widthOfTextAtSize(toWinAnsi(s).text, sz);
      const pad = o.kind === 'note' ? NOTE_PAD : 0;
      if (o.kind === 'note') page.drawRectangle({ x: o.x, y, width: o.w, height: o.h, color: L.rgb(1, 0.965, 0.75), borderColor: color, borderWidth: 1 });
      let replaced = 0;
      linesOf(o, measure).forEach((line, n) => {
        const t = toWinAnsi(line);
        replaced += t.replaced;
        if (!t.text.trim()) return;
        page.drawText(t.text, {
          x: o.x + pad, y: H - (o.y + pad + n * size * LINE_HEIGHT + size * ASCENT), size, font: f,
          color: o.kind === 'note' ? L.rgb(0.12, 0.14, 0.16) : color,
        });
      });
      return replaced;
    }
  }
}

