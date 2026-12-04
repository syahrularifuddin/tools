// Canvas drawing for add-text-to-image and its presets. Loaded with import() after a file is chosen.
import { makeCanvas, type Source } from '../image-border/draw';
import { FONTS } from '../social-image-maker/logic';
import { anchorPos, captionLayout, fitLines, place, textBlock, tilePositions, type Block, type Measure } from './logic';

export const IMPACT = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Franklin Gothic Bold", "Arial Black", sans-serif';
const family = (font: string) => (font === 'impact' ? IMPACT : FONTS[font] ?? FONTS.sans);

interface Ink { color: string; outline: number; outlineColor: string; shadow: boolean; font: string; bold: boolean; align: string }

function setup(ctx: CanvasRenderingContext2D, ink: Ink): Measure {
  return (s, px) => { ctx.font = `${ink.bold ? 700 : 400} ${px}px ${family(ink.font)}`; return ctx.measureText(s).width; };
}

/** Draw wrapped lines with the box's top-left at (x, y); `outline` is a fraction of the font size. */
function drawBlock(ctx: CanvasRenderingContext2D, b: Block, x: number, y: number, ink: Ink) {
  ctx.save();
  ctx.font = `${ink.bold ? 700 : 400} ${b.size}px ${family(ink.font)}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = ink.align === 'left' ? 'left' : ink.align === 'right' ? 'right' : 'center';
  const tx = ink.align === 'left' ? x : ink.align === 'right' ? x + b.w : x + b.w / 2;
  if (ink.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = b.size * 0.15; ctx.shadowOffsetY = b.size * 0.05; }
  ctx.lineJoin = 'round';
  ctx.lineWidth = b.size * ink.outline * 2;
  ctx.strokeStyle = ink.outlineColor;
  ctx.fillStyle = ink.color;
  b.lines.forEach((line, i) => {
    const ty = y + i * b.lineHeight + b.lineHeight / 2;
    if (ink.outline > 0) ctx.strokeText(line, tx, ty);
    ctx.fillText(line, tx, ty);
  });
  ctx.restore();
}

function withImage(src: Source, H = src.height, top = 0) {
  const c = makeCanvas(src.width, H);
  c.ctx.drawImage(src.img, 0, top, src.width, src.height);
  return c;
}

const margin = (W: number, H: number) => Math.round(Math.min(W, H) * 0.04);

export interface TextOpts extends Ink { text: string; x: number; y: number; size: number }

/** Text block placed at x/y (percent of the free space), sized as a percentage of the image width. */
export function text(src: Source, o: TextOpts): HTMLCanvasElement {
  const { canvas, ctx } = withImage(src);
  const W = src.width, H = src.height, m = margin(W, H);
  const b = textBlock(o.text, W - 2 * m, Math.max(4, (W * o.size) / 100), setup(ctx, o));
  const p = place(o.x / 100, o.y / 100, W, H, b.w, b.h, m);
  drawBlock(ctx, b, p.x, p.y, o);
  return canvas;
}

export interface CaptionOpts extends Ink { text: string; size: number; pad: number; bar: string; position: string }

/** A bar of colour with wrapped text, added above or below the image. */
export function caption(src: Source, o: CaptionOpts): HTMLCanvasElement {
  const W = src.width;
  const probe = makeCanvas(1, 1);
  const L = captionLayout(o.text, W, src.height, Math.max(4, (W * o.size) / 100), (W * o.pad) / 100, setup(probe.ctx, o));
  probe.canvas.width = 0;
  const top = o.position === 'top';
  const { canvas, ctx } = withImage(src, L.H, top ? L.barH : 0);
  if (L.barH) {
    const y0 = top ? 0 : src.height;
    ctx.fillStyle = o.bar;
    ctx.fillRect(0, y0, W, L.barH);
    const x = o.align === 'left' ? L.pad : o.align === 'right' ? W - L.pad - L.block.w : (W - L.block.w) / 2;
    drawBlock(ctx, L.block, x, y0 + L.pad, o);
  }
  return canvas;
}

export interface MemeOpts { top: string; bottom: string; upper: boolean; size: number }

/** Classic meme: top and bottom text in white with a black outline, each shrunk to fit a quarter of the height. */
export function meme(src: Source, o: MemeOpts): HTMLCanvasElement {
  const { canvas, ctx } = withImage(src);
  const W = src.width, H = src.height, m = margin(W, H);
  const ink: Ink = { color: '#ffffff', outline: 0.08, outlineColor: '#000000', shadow: false, font: 'impact', bold: true, align: 'center' };
  const measure = setup(ctx, ink);
  const fit = (t: string) => fitLines(o.upper ? t.toUpperCase() : t, W - 2 * m, H * 0.28, measure, Math.max(6, (W * o.size) / 100), Math.max(6, W * 0.03));
  const t = fit(o.top), b = fit(o.bottom);
  drawBlock(ctx, t, (W - t.w) / 2, m, ink);
  drawBlock(ctx, b, (W - b.w) / 2, H - m - b.h, ink);
  return canvas;
}

export interface MarkOpts extends Ink { text: string; logo: Source | null; size: number; opacity: number; layout: string; anchor: string; margin: number; angle: number; spacing: number }

/** Text or logo watermark: once at an anchor, or tiled across the image at an angle. */
export function watermark(src: Source, o: MarkOpts): HTMLCanvasElement {
  const { canvas, ctx } = withImage(src);
  const W = src.width, H = src.height;
  const tw = Math.max(4, (W * o.size) / 100);
  let th: number, draw: (x: number, y: number) => void;
  if (o.logo) {
    const logo = o.logo;
    th = Math.max(1, (tw * logo.height) / logo.width);
    draw = (x, y) => ctx.drawImage(logo.img, x, y, tw, th);
  } else {
    const measure = setup(ctx, o);
    const one = o.text.replace(/\s+/g, ' ').trim();
    const w100 = measure(one, 100);
    const b = textBlock(one, Infinity, w100 > 0 ? (100 * tw) / w100 : 10, measure);
    th = b.h;
    draw = (x, y) => drawBlock(ctx, { ...b, w: tw }, x, y, { ...o, align: 'center' });
    if (!b.lines.length) return canvas;
  }
  ctx.globalAlpha = Math.min(1, Math.max(0, o.opacity / 100));
  if (o.layout === 'tiled') {
    const a = (o.angle * Math.PI) / 180;
    for (const p of tilePositions(W, H, tw, th, (tw * o.spacing) / 100, o.angle)) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      draw(-tw / 2, -th / 2);
      ctx.restore();
    }
  } else {
    const p = anchorPos(o.anchor, W, H, tw, th, (Math.min(W, H) * o.margin) / 100);
    draw(p.x, p.y);
  }
  return canvas;
}
