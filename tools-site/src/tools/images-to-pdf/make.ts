// Builds the PDF in the browser: decodes each image (shared B9 decoder), embeds PNG/JPEG bytes as
// they are when possible, redraws anything else (and EXIF-rotated JPEGs) on a canvas first.
import { canvasToBlob, makeCanvas } from '../../lib/files';
import { openImage } from '../image-convert/image';
import { parseMetadata } from '../image-metadata/logic';
import { pdfLib } from '../pdf-organizer/pages';
import { embedKind, pageFor, placeImage, type Fit, type Orientation, type PageChoice } from './logic';

export interface Options { page: PageChoice; orientation: Orientation; fit: Fit; margin: number }

export async function imagesToPdf(files: File[], o: Options, onProgress: (done: number) => void): Promise<{ bytes: Uint8Array; pages: number }> {
  const { PDFDocument, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = await pdfLib();
  const doc = await PDFDocument.create();
  for (const [i, file] of files.entries()) {
    const src = await openImage(file);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = embedKind(file.type, file.name);
      let img = null;
      try {
        if (kind === 'png') img = await doc.embedPng(bytes);
        else if (kind === 'jpeg' && orientation(bytes) === 1) img = await doc.embedJpg(bytes);
      } catch { img = null; } // unusual PNG/JPEG variants: redraw below
      if (!img) {
        const { canvas, ctx } = makeCanvas(src.width, src.height);
        ctx.drawImage(src.img, 0, 0, src.width, src.height);
        const jpeg = kind === 'jpeg';
        const blob = await canvasToBlob(canvas, jpeg ? 'image/jpeg' : 'image/png', jpeg ? 0.92 : undefined);
        canvas.width = canvas.height = 0;
        const data = new Uint8Array(await blob.arrayBuffer());
        img = jpeg ? await doc.embedJpg(data) : await doc.embedPng(data);
      }
      const [W, H] = pageFor(src.width, src.height, o.page, o.orientation, o.margin);
      const page = doc.addPage([W, H]);
      const r = placeImage(W, H, src.width, src.height, o.margin, o.fit);
      if (o.fit === 'cover') page.pushOperators(pushGraphicsState(), rectangle(o.margin, o.margin, W - 2 * o.margin, H - 2 * o.margin), clip(), endPath());
      page.drawImage(img, { x: r.x, y: r.y, width: r.w, height: r.h });
      if (o.fit === 'cover') page.pushOperators(popGraphicsState());
    } finally {
      src.close();
    }
    onProgress(i + 1);
  }
  doc.setCreator('Halo Tools');
  return { bytes: await doc.save({ useObjectStreams: true }), pages: files.length };
}

function orientation(bytes: Uint8Array): number {
  try { return parseMetadata(bytes).orientation; } catch { return 1; }
}
