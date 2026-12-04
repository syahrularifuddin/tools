// Canvas drawing for the social image resizer. Loaded with import() after a file is chosen.
import { makeCanvas, scaled, type Source } from '../image-border/draw';
import { ratioCrop, type Anchor } from '../image-transform/logic';
import { placement, type Fit } from './logic';

export function place(src: Source, W: number, H: number, fit: Fit, anchor: Anchor, background: string): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.imageSmoothingQuality = 'high';
  if (fit === 'blur') {
    // A tiny cover-fitted copy stretched back up is a cheap, portable blur (canvas filters aren't everywhere).
    const tiny = scaled(src, ratioCrop(src.width, src.height, W / H), Math.max(1, W / 40), Math.max(1, H / 40));
    ctx.drawImage(tiny, 0, 0, W, H);
    tiny.width = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, 0, W, H);
  } else if (fit === 'fit') {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, W, H);
  }
  const { crop, dst } = placement(src.width, src.height, W, H, fit, anchor);
  const part = scaled(src, crop, dst.w, dst.h);
  ctx.drawImage(part, dst.x, dst.y);
  part.width = 0;
  return canvas;
}
