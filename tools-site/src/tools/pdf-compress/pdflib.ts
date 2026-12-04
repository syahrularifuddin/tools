// pdf-lib helpers for the B14 tools that write PDFs (compress, redact). pdf-lib and fflate load on first use.
import type { PDFDocument, PDFContext, PDFObject } from '@cantoo/pdf-lib';

export const pdfLib = () => import('@cantoo/pdf-lib');

/**
 * Load a PDF for writing. With the password that opened it in pdf.js (or none for files that only
 * have an owner password), decrypts it and drops the old encryption objects, so the saved copy is
 * an ordinary, unprotected PDF.
 */
export async function loadForEdit(bytes: Uint8Array, password = ''): Promise<PDFDocument> {
  const { PDFDocument } = await pdfLib();
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false, ...(password ? { password } : {}) });
  } catch (e) {
    if ((e as Error)?.name !== 'EncryptedPDFError' && !/encrypted/i.test((e as Error)?.message ?? '')) throw e;
    doc = await PDFDocument.load(bytes, { updateMetadata: false, password });
  }
  if ((doc.context as PDFContext & { isDecrypted?: boolean }).isDecrypted) await dropUnreachable(doc);
  return doc;
}

/** Delete every indirect object that the trailer (catalog, info) doesn't lead to. Returns how many went. */
export async function dropUnreachable(doc: PDFDocument): Promise<number> {
  const { PDFRef, PDFDict, PDFArray, PDFStream } = await pdfLib();
  const ctx = doc.context;
  const seen = new Set<string>();
  const stack: PDFObject[] = [ctx.trailerInfo.Root, ctx.trailerInfo.Info].filter(Boolean) as PDFObject[];
  while (stack.length) {
    const o = stack.pop()!;
    if (o instanceof PDFRef) {
      const k = o.toString();
      if (seen.has(k)) continue;
      seen.add(k);
      const t = ctx.lookup(o);
      if (t) stack.push(t);
    } else if (o instanceof PDFDict) {
      for (const [, v] of o.entries()) stack.push(v);
    } else if (o instanceof PDFArray) {
      stack.push(...o.asArray());
    } else if (o instanceof PDFStream) {
      stack.push(o.dict);
    }
  }
  let n = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) {
    if (!seen.has(ref.toString())) { ctx.delete(ref); n++; }
  }
  return n;
}

/** Deflate streams stored without any filter (common in some generators). Returns how many were packed. */
export async function deflateRawStreams(doc: PDFDocument): Promise<number> {
  const [{ PDFRawStream, PDFName }, { zlibSync }] = await Promise.all([pdfLib(), import('fflate')]);
  let n = 0;
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.dict.has(PDFName.of('Filter')) || obj.dict.has(PDFName.of('DecodeParms'))) continue;
    const raw = obj.getContents();
    if (raw.length < 256) continue;
    const packed = zlibSync(raw, { level: 9 });
    if (packed.length >= raw.length * 0.95) continue;
    const dict = obj.dict.clone(doc.context);
    dict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
    dict.set(PDFName.of('Length'), doc.context.obj(packed.length));
    doc.context.assign(ref, PDFRawStream.of(dict, packed));
    n++;
  }
  return n;
}

/** Add a full-page image page of (w × h) points. `jpeg` true embeds JPEG bytes, else PNG. */
export async function addImagePage(out: PDFDocument, bytes: Uint8Array, jpeg: boolean, w: number, h: number): Promise<void> {
  const img = jpeg ? await out.embedJpg(bytes) : await out.embedPng(bytes);
  const page = out.addPage([w, h]);
  page.drawImage(img, { x: 0, y: 0, width: w, height: h });
}

export const blobBytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

/** Saved bytes as a PDF Blob. */
export const pdfBlob = (bytes: Uint8Array) => new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
