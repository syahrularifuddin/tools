// Browser side shared by the B11 image tools: open a file, let the tool draw a new canvas from it,
// encode the result. Files stay in memory. Loaded with import() once a file is chosen.
import { makeCanvas } from '../../lib/files';
import { openImage, encode, render, resolveOutput, type Source, type Done } from '../image-convert/image';
import { outName, type OutFormat } from '../image-convert/formats';

export type { Source, Done };
export { makeCanvas };

export interface Out { format: OutFormat | 'same'; quality?: number; suffix: string }

/** Open `file`, draw with `draw`, encode. JPEG output is flattened onto white (it has no transparency). */
export async function drawFile(file: File, draw: (src: Source) => HTMLCanvasElement, o: Out): Promise<Done> {
  const src = await openImage(file);
  try {
    const { fmt, background } = await resolveOutput(src, { format: o.format, quality: o.quality ?? 0.92 });
    let canvas = draw(src);
    if (fmt === 'jpeg') {
      const flat = makeCanvas(canvas.width, canvas.height);
      flat.ctx.fillStyle = background ?? '#ffffff';
      flat.ctx.fillRect(0, 0, canvas.width, canvas.height);
      flat.ctx.drawImage(canvas, 0, 0);
      canvas.width = 0;
      canvas = flat.canvas;
    }
    const [width, height] = [canvas.width, canvas.height];
    const blob = await encode(canvas, fmt, o.quality ?? 0.92);
    const notes = src.format === 'gif' ? ['First frame only'] : [];
    return { blob, name: outName(file.name, fmt, o.suffix), width, height, inWidth: src.width, inHeight: src.height, notes };
  } finally { src.close(); }
}

/** Part of a source (source pixels) scaled to w × h with good downscaling. Caller releases it (width = 0). */
export function scaled(src: Source, crop: { x: number; y: number; w: number; h: number } | null, w: number, h: number): HTMLCanvasElement {
  return render(src, { crop, width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
}

/** Rounded-rectangle path (radius clamped to half the short side). */
export function roundPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr) ctx.roundRect(x, y, w, h, rr); else ctx.rect(x, y, w, h);
}
