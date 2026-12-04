// Applies page plans (./logic.ts) to real PDFs with pdf-lib, which loads on first use. See the API notes at the top of ./logic.ts.
import type { PDFDocument, PDFPage } from '@cantoo/pdf-lib';
import { dropOrphanPages, loadForEdit, pdfLib, pdfBlob } from '../pdf-compress/pdflib';
import { A4, addRotation, type Plan } from './logic';

export { pdfLib, pdfBlob };

/** Open PDF bytes for editing. With the password that opened it in pdf.js, the copy is decrypted (saved without protection). */
export const loadPdf = (bytes: Uint8Array, password = ''): Promise<PDFDocument> => loadForEdit(bytes, password);

/**
 * A new document holding the plan's pages. Each source's pages are copied in one pass, so
 * duplicated pages share their fonts and images. Title, author, subject, keywords and creator
 * come from source 0. Bookmarks and interactive form fields are not carried over (filled-in
 * values stay visible).
 */
export async function buildFromPlan(sources: PDFDocument[], plan: Plan): Promise<PDFDocument> {
  const { PDFDocument, degrees } = await pdfLib();
  const out = await PDFDocument.create({ updateMetadata: false });
  const queues = new Map<number, PDFPage[]>();
  for (let d = 0; d < sources.length; d++) {
    const idx = plan.filter((p) => (p.doc ?? 0) === d && p.page !== null).map((p) => p.page as number);
    if (idx.length) queues.set(d, await out.copyPages(sources[d], idx));
  }
  let last: [number, number] = A4;
  for (const p of plan) {
    if (p.page === null) {
      const size = p.size ?? last;
      out.addPage(size).setRotation(degrees(p.rotate ?? 0));
      continue;
    }
    const page = out.addPage(queues.get(p.doc ?? 0)!.shift()!);
    if (p.rotate) page.setRotation(degrees(addRotation(page.getRotation().angle, p.rotate)));
    const { width, height } = page.getSize();
    last = [width, height];
  }
  const src = sources[0];
  if (src) {
    const title = src.getTitle(), author = src.getAuthor(), subject = src.getSubject(), keywords = src.getKeywords(), creator = src.getCreator();
    if (title) out.setTitle(title);
    if (author) out.setAuthor(author);
    if (subject) out.setSubject(subject);
    if (keywords) out.setKeywords(keywords.split(/\s*[,;]\s*|\s+/).filter(Boolean));
    if (creator) out.setCreator(creator);
  }
  await dropOrphanPages(out);
  return out;
}

/** Save compactly (object streams). */
export const savePdf = (doc: PDFDocument): Promise<Uint8Array> => doc.save({ useObjectStreams: true });
