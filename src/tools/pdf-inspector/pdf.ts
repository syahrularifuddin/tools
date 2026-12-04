// pdf-lib side of the metadata tools (pdf-lib loads on first use). Also used by pdf-protect to put back
// Info text that pdf-lib cannot read from some encrypted files (pdf.js reads it correctly).
import type { PDFDocument } from '@cantoo/pdf-lib';
import { pdfLib } from '../pdf-organizer/pages';
import { dropUnreachable } from '../pdf-compress/pdflib';
import { TEXT_FIELDS, type TextField } from './logic';

/** The trailer's Info dictionary, created when missing (pdf-lib's own getter is private). */
async function infoDict(doc: PDFDocument) {
  const { PDFDict } = await pdfLib();
  const ctx = doc.context;
  const d = ctx.lookup(ctx.trailerInfo.Info);
  if (d instanceof PDFDict) return d;
  const fresh = ctx.obj({});
  ctx.trailerInfo.Info = ctx.register(fresh);
  return fresh;
}

/** Set (or, when empty, delete) Info text entries. Keys not given are left alone. */
export async function setInfoText(doc: PDFDocument, values: Partial<Record<TextField, string>>): Promise<void> {
  const { PDFName, PDFHexString } = await pdfLib();
  const info = await infoDict(doc);
  for (const k of TEXT_FIELDS) {
    const v = values[k];
    if (v === undefined) continue;
    if (v.trim()) info.set(PDFName.of(k), PDFHexString.fromText(v.trim()));
    else info.delete(PDFName.of(k));
  }
}

/** Write the edited metadata: text fields, the two dates (null deletes), and drop the catalog XMP so viewers don't show stale values. */
export async function writeInfo(doc: PDFDocument, values: Record<TextField, string>, created: Date | null, modified: Date | null): Promise<{ xmpRemoved: boolean }> {
  const { PDFName } = await pdfLib();
  await setInfoText(doc, values);
  const info = await infoDict(doc);
  if (created) doc.setCreationDate(created); else info.delete(PDFName.of('CreationDate'));
  if (modified) doc.setModificationDate(modified); else info.delete(PDFName.of('ModDate'));
  const xmpRemoved = doc.catalog.has(PDFName.of('Metadata'));
  if (xmpRemoved) {
    doc.catalog.delete(PDFName.of('Metadata'));
    await dropUnreachable(doc);
  }
  return { xmpRemoved };
}

export interface Stripped { info: string[]; xmp: boolean; pageXmp: number; pieceInfo: number }

/** Remove the Info dictionary, document and page XMP and private app data (PieceInfo), then every object left unreferenced. */
export async function stripMetadata(doc: PDFDocument): Promise<Stripped> {
  const { PDFName, PDFDict, PDFHexString } = await pdfLib();
  const ctx = doc.context;
  // The file /ID links copies of the same document: give the cleaned copy a fresh random one.
  // (An encrypted file's ID is part of its key, so it stays; loadPdf decrypts before we get here.)
  if (!ctx.trailerInfo.Encrypt) {
    const id = () => PDFHexString.fromBytes(crypto.getRandomValues(new Uint8Array(16)));
    ctx.trailerInfo.ID = ctx.obj([id(), id()]);
  }
  const infoDict = ctx.lookup(ctx.trailerInfo.Info);
  const info = infoDict instanceof PDFDict ? infoDict.keys().map((k) => k.decodeText()) : [];
  ctx.trailerInfo.Info = undefined;
  const meta = PDFName.of('Metadata'), piece = PDFName.of('PieceInfo');
  const xmp = doc.catalog.has(meta);
  doc.catalog.delete(meta);
  let pieceInfo = doc.catalog.has(piece) ? 1 : 0;
  doc.catalog.delete(piece);
  let pageXmp = 0;
  for (const p of doc.getPages()) {
    if (p.node.has(meta)) { pageXmp++; p.node.delete(meta); }
    if (p.node.has(piece)) { pieceInfo++; p.node.delete(piece); }
  }
  await dropUnreachable(doc);
  return { info, xmp, pageXmp, pieceInfo };
}
