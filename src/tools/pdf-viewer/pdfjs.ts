// The one pdf.js loader for every PDF tool. Import from here; don't call pdfjs-dist directly.
//
//   openPdf(bytes, { password?, onProgress? }) -> Promise<PdfDoc>
//       Loads pdf.js on first use (lazy import), copies the bytes (pdf.js takes ownership of the
//       buffer it is given, so the caller's copy stays usable for pdf-lib), opens the document.
//       Rejects with PdfError: code 'password' (needs one), 'wrong-password', 'too-many-pages'
//       (over MAX_PAGES), 'invalid' (not a PDF / damaged).
//   renderPage(doc, pageNumber, scale, { background?, rotation?, canvas? }) -> Promise<HTMLCanvasElement>
//       Renders a 1-based page at `scale` (1 = 72 dpi, so dpi / 72) onto a new canvas (or onto
//       `canvas`, e.g. one bound in a Svelte template, resized to fit), white background by
//       default. Canvases are capped at MAX_CANVAS_PIXELS (scale is reduced).
//       Svelte lint forbids inserting DOM nodes yourself: render into a bound <canvas>, or turn the
//       canvas into a Blob (lib/files canvasToBlob) and show it with components/BlobImg.
//   pageSize(doc, n) -> Promise<{ width, height }> in PDF points at scale 1, rotation applied.
//   destroy(doc) -> frees the document and its worker; call it when a new file replaces the old.
//   pdfjs() -> the pdf.js module itself (for OPS constants etc.), loaded on first use.
//   errorMessage(e) -> a short human sentence for any error thrown above.
//
// Privacy: only bytes are ever passed (never a URL). No CMap, standard-font, ICC or wasm URLs are
// given and worker fetching is off, so pdf.js never requests anything; missing standard fonts fall
// back to local system fonts.
import type { PDFDocumentProxy } from 'pdfjs-dist';
// The worker is bundled by Vite as its own same-origin .js chunk (`?worker&url`), so it is served with
// a JavaScript MIME type and the /_astro/*.js worker CSP header. Only this URL string is in the page graph.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?worker&url';
type DocumentInitParameters = Parameters<typeof import('pdfjs-dist').getDocument>[0];

export type PdfDoc = PDFDocumentProxy;
/** What PdfOpen.svelte hands over: the file, its original bytes (for pdf-lib), the open document, the password that worked. */
export interface Opened { file: File; bytes: Uint8Array; doc: PdfDoc; password: string }
export const MAX_PAGES = 500;
export const MAX_CANVAS_PIXELS = 40_000_000;

export type PdfErrorCode = 'password' | 'wrong-password' | 'too-many-pages' | 'invalid';
export class PdfError extends Error {
  constructor(public code: PdfErrorCode, message: string) { super(message); }
}

type PdfJs = typeof import('pdfjs-dist');
let mod: Promise<PdfJs> | null = null;

export function pdfjs(): Promise<PdfJs> {
  mod ??= import('pdfjs-dist').then((m) => {
    m.GlobalWorkerOptions.workerSrc = workerUrl;
    return m;
  });
  mod.catch(() => (mod = null)); // a failed load can be retried
  return mod;
}

export async function openPdf(
  data: ArrayBuffer | Uint8Array,
  opts: { password?: string; onProgress?: (fraction: number) => void } = {},
): Promise<PdfDoc> {
  const m = await pdfjs();
  const params = {
    data: new Uint8Array(data).slice(),
    password: opts.password || undefined,
    isEvalSupported: false, // not read by pdf.js 6 (it no longer evaluates code); kept for older builds
    useWorkerFetch: false,
    useSystemFonts: true,
    useWasm: false,
    enableXfa: false,
    disableWorkerRendering: true,
    stopAtErrors: false,
    verbosity: 0, // errors only, no console noise for every missing font
  } as DocumentInitParameters;
  const task = m.getDocument(params);
  if (opts.onProgress) task.onProgress = (p: { loaded: number; total: number }) => opts.onProgress!(p.total ? Math.min(1, p.loaded / p.total) : 0);
  let doc: PdfDoc;
  try {
    doc = await task.promise;
  } catch (e) {
    const name = (e as { name?: string })?.name;
    if (name === 'PasswordException') {
      const wrong = (e as { code?: number }).code === m.PasswordResponses.INCORRECT_PASSWORD;
      throw new PdfError(wrong ? 'wrong-password' : 'password', wrong ? 'That password is not right. Try again.' : 'This PDF is protected. Enter its password to open it.');
    }
    throw new PdfError('invalid', 'This file could not be read as a PDF. It may be damaged or not a PDF.');
  }
  if (doc.numPages > MAX_PAGES) {
    const n = doc.numPages;
    await destroy(doc);
    throw new PdfError('too-many-pages', `This PDF has ${n.toLocaleString('en-US')} pages; these tools handle up to ${MAX_PAGES}.`);
  }
  return doc;
}

export async function pageSize(doc: PdfDoc, n: number): Promise<{ width: number; height: number }> {
  const vp = (await doc.getPage(n)).getViewport({ scale: 1 });
  return { width: vp.width, height: vp.height };
}

export async function renderPage(
  doc: PdfDoc, n: number, scale: number,
  opts: { background?: string; rotation?: number; canvas?: HTMLCanvasElement } = {},
): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(n);
  let vp = page.getViewport({ scale, rotation: (page.rotate + (opts.rotation ?? 0)) % 360 });
  const px = vp.width * vp.height;
  if (px > MAX_CANVAS_PIXELS) vp = page.getViewport({ scale: scale * Math.sqrt(MAX_CANVAS_PIXELS / px), rotation: vp.rotation });
  const canvas = opts.canvas ?? document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  await page.render({ canvas, viewport: vp, background: opts.background ?? '#ffffff' }).promise;
  page.cleanup();
  return canvas;
}

export async function destroy(doc: PdfDoc | null | undefined): Promise<void> {
  if (doc) await doc.loadingTask.destroy().catch(() => {}); // pdf.js 6: the loading task owns the document
}

export function errorMessage(e: unknown): string {
  if (e instanceof PdfError) return e.message;
  const msg = e instanceof Error ? e.message : String(e);
  return msg && msg.length < 160 ? msg : 'Something went wrong while reading this PDF.';
}
