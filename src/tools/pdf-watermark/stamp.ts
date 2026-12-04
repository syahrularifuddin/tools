// Draws text stamps (./logic.ts) onto pages with pdf-lib's standard fonts.
import type { PDFDocument, PDFFont } from '@cantoo/pdf-lib';
import { pdfLib } from '../pdf-organizer/pages';
import { fillTemplate, hexToRgb01, placeText, toWinAnsi, type FontKey, type Stamp } from './logic';

const FONT_NAMES: Record<FontKey, string> = {
  helvetica: 'Helvetica', 'helvetica-bold': 'Helvetica-Bold', times: 'Times-Roman', 'times-bold': 'Times-Bold', courier: 'Courier', 'courier-bold': 'Courier-Bold',
};

/**
 * Stamp `pages` (1-based) of `doc`. `vars(k)` gives the template values for the k-th stamped page
 * ({n}, {total}, {bates}…). Returns how many characters had to be replaced with '?'.
 */
export async function applyStamps(
  doc: PDFDocument, pages: number[], stamps: Stamp[], margin: number, vars: (k: number) => Record<string, string | number>,
): Promise<number> {
  const { rgb, degrees } = await pdfLib();
  const fonts = new Map<FontKey, PDFFont>();
  let replaced = 0;
  const all = doc.getPages();
  for (const [k, n] of pages.entries()) {
    const page = all[n - 1];
    const crop = page.getCropBox();
    const rotate = page.getRotation().angle;
    for (const st of stamps) {
      const t = toWinAnsi(fillTemplate(st.text, vars(k)));
      replaced += t.replaced;
      if (!t.text.trim()) continue;
      let font = fonts.get(st.font);
      if (!font) { font = await doc.embedFont(FONT_NAMES[st.font]); fonts.set(st.font, font); }
      const w = font.widthOfTextAtSize(t.text, st.size);
      const h = font.heightAtSize(st.size, { descender: false });
      const at = placeText(crop, rotate, st.pos, w, h, margin, st.angle);
      const c = hexToRgb01(st.color) ?? { r: 0, g: 0, b: 0 };
      page.drawText(t.text, { x: at.x, y: at.y, rotate: degrees(at.angle), size: st.size, font, color: rgb(c.r, c.g, c.b), opacity: st.opacity });
    }
  }
  return replaced;
}
