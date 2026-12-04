// Draws annotation objects on a canvas: the preview (scaled) and the full-size export use the same code.
import { FONTS } from '../social-image-maker/logic';
import { luma } from '../image-effects/ops';
import { hexRgb } from '../image-effects/logic';
import type { Obj } from './logic';

/** Objects are in oriented image px; `s` scales them and (ox, oy) is the image px at the canvas corner. */
export function drawObjects(ctx: CanvasRenderingContext2D, objs: Obj[], s: number, ox: number, oy: number) {
  ctx.save();
  ctx.setTransform(s, 0, 0, s, -ox * s, -oy * s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const o of objs) {
    const p = o.pts;
    ctx.strokeStyle = ctx.fillStyle = o.color;
    ctx.lineWidth = o.width;
    ctx.beginPath();
    if (o.kind === 'rect') {
      ctx.rect(Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.abs(p[2] - p[0]), Math.abs(p[3] - p[1]));
      if (o.fill) ctx.fill(); else ctx.stroke();
    } else if (o.kind === 'ellipse') {
      ctx.ellipse((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, Math.abs(p[2] - p[0]) / 2, Math.abs(p[3] - p[1]) / 2, 0, 0, Math.PI * 2);
      if (o.fill) ctx.fill(); else ctx.stroke();
    } else if (o.kind === 'text') {
      text(ctx, o);
    } else {
      ctx.moveTo(p[0], p[1]);
      for (let i = 2; i + 1 < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      if (p.length === 2) ctx.lineTo(p[0] + 0.01, p[1]); // a single tap still leaves a dot
      ctx.stroke();
      if (o.kind === 'arrow') head(ctx, p[0], p[1], p[2], p[3], o.width);
    }
  }
  ctx.restore();
}

function head(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(8, w * 4);
  ctx.beginPath();
  ctx.moveTo(x2 + Math.cos(a) * w / 2, y2 + Math.sin(a) * w / 2);
  ctx.lineTo(x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45));
  ctx.lineTo(x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45));
  ctx.closePath();
  ctx.fill();
}

function text(ctx: CanvasRenderingContext2D, o: Obj) {
  const lines = o.text.split('\n'), lh = o.size * 1.2;
  ctx.font = `700 ${o.size}px ${FONTS[o.font] ?? FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Outline in black or white, whichever contrasts with the text colour.
  ctx.strokeStyle = luma(...hexRgb(o.color)) > 128 ? '#000000' : '#ffffff';
  ctx.lineWidth = o.size * 0.12;
  lines.forEach((l, i) => {
    const y = o.pts[1] + (i - (lines.length - 1) / 2) * lh;
    if (o.fill) ctx.strokeText(l, o.pts[0], y);
    ctx.fillText(l, o.pts[0], y);
  });
}
