// Canvas drawing for image-border and its presets. Loaded with import() after a file is chosen.
import { makeCanvas, roundPath, scaled, type Source } from './draw';
import { avatarCrop, avatarSize, frameLayout } from './logic';

export interface FrameStyle { margin: number; border: number; radius: number; shadow: number; borderColor: string; background: string | null }

/** Image inside an optional border, on an optional background with an optional soft shadow. */
export function frame(src: Source, o: FrameStyle): HTMLCanvasElement {
  const f = frameLayout(src.width, src.height, o);
  const { canvas, ctx } = makeCanvas(f.W, f.H);
  if (o.background) { ctx.fillStyle = o.background; ctx.fillRect(0, 0, f.W, f.H); }
  const { outer: b, inner: i } = f;
  if (o.shadow > 0 || b.w > i.w) {
    ctx.save();
    if (o.shadow > 0) { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = o.shadow; ctx.shadowOffsetY = Math.round(o.shadow / 3); }
    ctx.fillStyle = o.borderColor;
    roundPath(ctx, b.x, b.y, b.w, b.h, b.r);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  roundPath(ctx, i.x, i.y, i.w, i.h, i.r);
  ctx.clip();
  ctx.drawImage(src.img, i.x, i.y, i.w, i.h);
  ctx.restore();
  return canvas;
}

export interface ShapeStyle { zoom: number; panX: number; panY: number; size: string; shape: 'circle' | 'rounded' | 'square'; ring: number; ringColor: string; background: string | null }

/** Square crop (zoom/pan) drawn as a circle, rounded square or square, with an optional ring inside the edge. */
export function shape(src: Source, o: ShapeStyle): HTMLCanvasElement {
  const crop = avatarCrop(src.width, src.height, o.zoom, o.panX, o.panY);
  const S = avatarSize(o.size, crop);
  const { canvas, ctx } = makeCanvas(S, S);
  const r = o.shape === 'circle' ? S / 2 : o.shape === 'rounded' ? S * 0.18 : 0;
  roundPath(ctx, 0, 0, S, S, r);
  ctx.save();
  ctx.clip();
  if (o.background) { ctx.fillStyle = o.background; ctx.fillRect(0, 0, S, S); }
  const part = scaled(src, crop, S, S);
  ctx.drawImage(part, 0, 0);
  part.width = 0;
  ctx.restore();
  const ring = Math.min(Math.max(0, o.ring), S / 4);
  if (ring) {
    ctx.lineWidth = ring;
    ctx.strokeStyle = o.ringColor;
    roundPath(ctx, ring / 2, ring / 2, S - ring, S - ring, Math.max(0, r - ring / 2));
    ctx.stroke();
  }
  return canvas;
}
