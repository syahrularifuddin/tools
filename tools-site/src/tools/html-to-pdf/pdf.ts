// Draw a laid-out document with pdf-lib's standard fonts. Loaded by the Tool with import() on first use.
import { layout, sanitizeBlocks, firstLine, type Block, type FontKey, type LayoutOptions } from './logic';
import { sanitize, markdownToHtml, htmlToBlocks } from './blocks';

export { docxToHtml } from './blocks';

/** Source text (or sanitised DOCX HTML) -> PDF bytes plus what the user should know about it. */
export async function convert(kind: 'html' | 'markdown' | 'docx', text: string, linkUrls: boolean, o: LayoutOptions & { serif: boolean }) {
  const html = kind === 'docx' ? text : kind === 'markdown' ? await markdownToHtml(text) : await sanitize(text);
  const parsed = htmlToBlocks(html, linkUrls);
  const { blocks, replaced } = sanitizeBlocks(parsed.blocks);
  const title = firstLine(blocks);
  const out = await makePdf(blocks, o, title);
  return { ...out, replaced, images: parsed.images, title };
}

export async function makePdf(blocks: Block[], o: LayoutOptions & { serif: boolean }, title: string): Promise<{ bytes: Uint8Array; pages: number }> {
  const { PDFDocument, StandardFonts, rgb } = await import('@cantoo/pdf-lib');
  const doc = await PDFDocument.create();
  const S = StandardFonts;
  const names: Record<FontKey, (typeof S)[keyof typeof S]> = o.serif
    ? { regular: S.TimesRoman, bold: S.TimesRomanBold, italic: S.TimesRomanItalic, boldItalic: S.TimesRomanBoldItalic, mono: S.Courier }
    : { regular: S.Helvetica, bold: S.HelveticaBold, italic: S.HelveticaOblique, boldItalic: S.HelveticaBoldOblique, mono: S.Courier };
  const fonts = {} as Record<FontKey, Awaited<ReturnType<typeof doc.embedFont>>>;
  for (const k of Object.keys(names) as FontKey[]) fonts[k] = await doc.embedFont(names[k]);

  const { pages } = layout(blocks, o, (t, f, size) => fonts[f].widthOfTextAtSize(t, size));
  const ink = rgb(0.12, 0.14, 0.16), muted = rgb(0.38, 0.4, 0.43), rule = rgb(0.75, 0.77, 0.8), codeBg = rgb(0.95, 0.96, 0.97);
  const H = o.pageHeight;
  for (const items of pages) {
    const page = doc.addPage([o.pageWidth, o.pageHeight]);
    for (const it of items) {
      if (it.kind === 'rect') page.drawRectangle({ x: it.x, y: H - it.y - it.h, width: it.w, height: it.h, color: codeBg });
      else if (it.kind === 'line') page.drawLine({ start: { x: it.x1, y: H - it.y1 }, end: { x: it.x2, y: H - it.y2 }, thickness: it.width, color: rule });
      else page.drawText(it.text, { x: it.x, y: H - it.y, size: it.size, font: fonts[it.font], color: it.muted ? muted : ink });
    }
  }
  if (title) doc.setTitle(title);
  doc.setCreator('Halo Tools');
  doc.setProducer('Halo Tools');
  return { bytes: await doc.save(), pages: pages.length };
}
