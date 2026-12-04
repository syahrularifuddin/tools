// Browser side of the image tools: decode a File, draw it with crop/resize/rotate/flip/frame,
// encode it. Files stay in memory; decoding uses createImageBitmap (off the main thread) and
// encoding uses canvas.toBlob (async). Shared by every B9 engine.
import { loadBitmap, makeCanvas, canvasToBlob } from '../../lib/files';
import { blobImage, release } from '../../lib/media';
import { readHeader, sizeError, downscaleSteps, sameFormat, outName, MIME, FORMAT_NAMES, type InFormat, type OutFormat } from './logic';
import { normAngle, outputSize, straightenZoom } from '../image-transform/logic';
import type { Rect } from '../image-resize/logic';

export interface Source { img: CanvasImageSource; width: number; height: number; format: InFormat; close(): void }

/** Result shown by Batch.svelte for one file. */
export interface Done { blob: Blob; name: string; width?: number; height?: number; inWidth?: number; inHeight?: number; notes?: string[] }

/** Read the first bytes and decode. Throws a short, user-facing message for anything unusable. */
export async function openImage(file: Blob): Promise<Source> {
  const head = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
  const info = readHeader(head);
  if (!info) throw new Error('Not an image file this tool can read.');
  if (info.width && info.height) { const e = sizeError(info.width, info.height); if (e) throw new Error(e); }
  const name = FORMAT_NAMES[info.format];
  if (info.format === 'svg') {
    const img = await blobImage(new Blob([file], { type: 'image/svg+xml' })).catch(() => { throw new Error('This SVG could not be drawn.'); });
    return { img, width: img.naturalWidth || 512, height: img.naturalHeight || 512, format: 'svg', close: () => release(img) };
  }
  let bmp: ImageBitmap;
  try { bmp = await loadBitmap(file); } catch {
    throw new Error(info.format === 'heic' || info.format === 'tiff'
      ? `${name} images can't be opened in this browser. Safari can, or export it as JPEG first.`
      : `This ${name} file could not be decoded. It may be damaged.`);
  }
  const e = sizeError(bmp.width, bmp.height);
  if (e) { bmp.close(); throw new Error(e); }
  return { img: bmp, width: bmp.width, height: bmp.height, format: info.format, close: () => bmp.close() };
}

export interface Plan {
  crop?: Rect | null;      // part of the source, in source pixels
  width: number;           // drawn size of that part
  height: number;
  rotate?: number;         // degrees
  straighten?: boolean;    // zoom to fill instead of growing the canvas
  flipH?: boolean;
  flipV?: boolean;
  pad?: number;            // frame in px
  background?: string | null; // fill (needed for JPEG; frame colour)
}

/** Draw a source according to a plan, downscaling in halving steps for quality. */
export function render(src: Source, p: Plan): HTMLCanvasElement {
  const c = p.crop ?? { x: 0, y: 0, w: src.width, h: src.height };
  let cur: CanvasImageSource = src.img;
  let [cx, cy, cw, ch] = [c.x, c.y, c.w, c.h];
  const steps = downscaleSteps(cw, ch, p.width, p.height);
  // All but the last step go through intermediate canvases; the last one is drawn with the transform.
  for (const [w, h] of steps.slice(0, -1)) {
    const { canvas, ctx } = makeCanvas(w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, cx, cy, cw, ch, 0, 0, w, h);
    if (cur instanceof HTMLCanvasElement) cur.width = 0;
    cur = canvas; [cx, cy, cw, ch] = [0, 0, w, h];
  }
  const rotate = p.rotate ?? 0, pad = Math.max(0, Math.round(p.pad ?? 0));
  const out = outputSize(p.width, p.height, { rotate, straighten: !!p.straighten, pad });
  const { canvas, ctx } = makeCanvas(out.w, out.h);
  if (p.background) { ctx.fillStyle = p.background; ctx.fillRect(0, 0, out.w, out.h); }
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(out.w / 2, out.h / 2);
  if (pad) { ctx.beginPath(); ctx.rect(-out.w / 2 + pad, -out.h / 2 + pad, out.w - 2 * pad, out.h - 2 * pad); ctx.clip(); }
  ctx.rotate((normAngle(rotate) * Math.PI) / 180);
  const zoom = p.straighten ? straightenZoom(p.width, p.height, rotate, out.w - 2 * pad, out.h - 2 * pad) : 1;
  ctx.scale((p.flipH ? -1 : 1) * zoom, (p.flipV ? -1 : 1) * zoom);
  ctx.drawImage(cur, cx, cy, cw, ch, -p.width / 2, -p.height / 2, p.width, p.height);
  if (cur instanceof HTMLCanvasElement) cur.width = 0;
  return canvas;
}

let avif: Promise<boolean> | null = null;
/** Whether this browser can encode AVIF from a canvas (checked once). */
export function canEncodeAvif(): Promise<boolean> {
  avif ??= canvasToBlob(makeCanvas(2, 2).canvas, 'image/avif', 0.5).then(() => true, () => false);
  return avif;
}

/** Encode a canvas; the canvas is released afterwards. */
export async function encode(canvas: HTMLCanvasElement, fmt: OutFormat, quality: number): Promise<Blob> {
  try { return await canvasToBlob(canvas, MIME[fmt], fmt === 'png' ? undefined : quality); }
  finally { canvas.width = 0; }
}

export interface Output { format: OutFormat | 'same'; quality: number; background?: string | null; suffix?: string }

/** Pick the real output format; JPEG gets a background because it has no transparency. */
export async function resolveOutput(src: Source, o: Output): Promise<{ fmt: OutFormat; background: string | null }> {
  const fmt = o.format === 'same' ? sameFormat(src.format, src.format === 'avif' && await canEncodeAvif()) : o.format;
  return { fmt, background: fmt === 'jpeg' ? (o.background || '#ffffff') : (o.background ?? null) };
}

/** The usual path: open, plan from the source size, draw, encode. */
export async function processFile(file: File, plan: (w: number, h: number) => Plan, o: Output): Promise<Done> {
  const src = await openImage(file);
  try {
    const { fmt, background } = await resolveOutput(src, o);
    const p = plan(src.width, src.height);
    p.background ||= background;
    const canvas = render(src, p);
    const [width, height] = [canvas.width, canvas.height];
    const blob = await encode(canvas, fmt, o.quality);
    const notes = src.format === 'gif' ? ['First frame only'] : [];
    return { blob, name: outName(file.name, fmt, o.suffix), width, height, inWidth: src.width, inHeight: src.height, notes };
  } finally { src.close(); }
}

/** Same size, no transform. */
export const identity = (w: number, h: number): Plan => ({ width: w, height: h });
