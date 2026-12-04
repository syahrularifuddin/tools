// Lays text out on PDF pages with pdf-lib (loaded on first use) and a standard font.
import { pdfLib } from '../pdf-organizer/pages';
import { toWinAnsi } from '../pdf-watermark/logic';
import { linesPerPage, paginate, wrapText } from './logic';

export const TEXT_FONTS = { helvetica: 'Helvetica', times: 'Times-Roman', courier: 'Courier' } as const;
export type TextFont = keyof typeof TEXT_FONTS;

export async function textToPdf(
  text: string,
  o: { font: TextFont; size: number; lineHeight: number; margin: number; page: [number, number]; title: string },
): Promise<{ bytes: Uint8Array; pages: number; replaced: number }> {
  const { PDFDocument } = await pdfLib();
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(TEXT_FONTS[o.font]);
  // sanitise per line so line breaks survive (toWinAnsi turns them into spaces)
  let replaced = 0;
  const clean = text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n').map((l) => {
    const t = toWinAnsi(l);
    replaced += t.replaced;
    return t.text;
  }).join('\n');
  const [w, h] = o.page;
  const lead = o.size * o.lineHeight;
  const lines = wrapText(clean, w - 2 * o.margin, (s) => font.widthOfTextAtSize(s, o.size));
  const pages = paginate(lines, linesPerPage(h, o.margin, lead));
  const ascent = font.heightAtSize(o.size, { descender: false });
  for (const pageLines of pages) {
    const page = doc.addPage([w, h]);
    pageLines.forEach((line, i) => {
      if (line) page.drawText(line, { x: o.margin, y: h - o.margin - ascent - i * lead, size: o.size, font });
    });
  }
  if (o.title) doc.setTitle(o.title);
  doc.setCreator('Halo Tools');
  return { bytes: await doc.save({ useObjectStreams: true }), pages: pages.length, replaced };
}
