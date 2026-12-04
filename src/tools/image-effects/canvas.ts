// Browser side of the B10 tools: pixels in and out of canvases, the shared worker.
import { makeCanvas } from '../../lib/files';
import { latestWorker } from '../../lib/worker';
import { render, encode, type Source } from '../image-convert/image';
import type { OutFormat } from '../image-convert/formats';
import type { Img } from './ops';
import type { Req } from './worker';

/** Longest side of live previews; the export (made on Download) is always full size. */
export const PREVIEW = 900;

export const toImageData = (a: Img) => new ImageData(a.data as Uint8ClampedArray<ArrayBuffer>, a.width, a.height);

/** The source drawn at w × h (high-quality downscale), as pixels. */
export function readPixels(src: Source, w: number, h: number): ImageData {
  const c = render(src, { width: w, height: h });
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  c.width = 0;
  return d;
}

/** Preview size and scale (preview px per image px). */
export function previewSize(w: number, h: number, max = PREVIEW): { w: number; h: number; k: number } {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)), k };
}

export async function encodeImg(a: Img, fmt: OutFormat, quality = 0.92): Promise<Blob> {
  const { canvas, ctx } = makeCanvas(a.width, a.height);
  ctx.putImageData(toImageData(a), 0, 0);
  return encode(canvas, fmt, quality);
}

/** A "latest wins" runner on the shared pixel worker. Use one per job kind (preview, export). */
export function pixelWorker<R>(): (req: Req, transfer?: Transferable[]) => Promise<R> {
  return latestWorker<Req, R>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
}

export const errText = (e: unknown, fallback: string) => (e instanceof Error && e.message && e.message !== 'superseded' ? e.message : fallback);
