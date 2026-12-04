// Draws the code image on a canvas. Loaded after the page (with the highlighter in logic.ts),
// so the first paint ships only the form.
import { LOOKS, gradientLine, FONTS } from '../social-image-maker/looks';
import { THEMES, MONO, tokenize, toLines, frame } from './logic';
export { canvasToBlob, downloadFiles, fmtBytes } from '../../lib/files';

export interface DrawOpts {
  code: string; lang: string; theme: string; backdrop: string; title: string;
  fs: number; pad: number; lineNumbers: boolean; chrome: boolean; scale: number;
}

/** Paint `o` on `c` (resizing it) and return the bitmap size. */
export function drawCode(c: HTMLCanvasElement, o: DrawOpts): { w: number; h: number } {
  const { fs, pad } = o;
  const lines = toLines(tokenize(o.code, o.lang));
  const theme = THEMES.find((t) => t.id === o.theme) ?? THEMES[0];
  const ctx = c.getContext('2d')!;
  const font = `${fs}px ${MONO}`;
  ctx.font = font;
  const codeW = Math.max(fs * 10, ...lines.map((l) => ctx.measureText(l.map((t) => t.v).join('')).width));
  const f = frame({ codeW, lines: lines.length, fontSize: fs, lineNumbers: o.lineNumbers, chrome: o.chrome, padding: pad, digitW: ctx.measureText('0').width });
  // Keep the bitmap within what browsers can allocate (16k per side, ~64 MP).
  const k = Math.max(0.25, Math.min(o.scale || 1, 16000 / f.w, 16000 / f.h, Math.sqrt(64e6 / (f.w * f.h))));
  c.width = Math.round(f.w * k); c.height = Math.round(f.h * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, f.w, f.h);

  const look = LOOKS.find((l) => l.id === o.backdrop);
  if (look) {
    const g = gradientLine(f.w, f.h, 135);
    const grad = ctx.createLinearGradient(g.x0, g.y0, g.x1, g.y1);
    grad.addColorStop(0, look.bg1); grad.addColorStop(1, look.bg2);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, f.w, f.h);
  }
  const radius = pad ? 12 : 0;
  ctx.save();
  if (look && pad) { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; }
  ctx.fillStyle = theme.bg;
  ctx.beginPath(); ctx.roundRect(pad, pad, f.winW, f.winH, radius); ctx.fill();
  ctx.restore();

  if (o.chrome) {
    ctx.fillStyle = theme.chrome;
    ctx.beginPath(); ctx.roundRect(pad, pad, f.winW, f.bar, [radius, radius, 0, 0]); ctx.fill();
    const r = fs * 0.32;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pad + f.inner + r + i * r * 3.2, pad + f.bar / 2, r, 0, Math.PI * 2); ctx.fill();
    });
    if (o.title.trim()) {
      ctx.font = `500 ${Math.round(fs * 0.8)}px ${FONTS.sans}`;
      ctx.fillStyle = theme.gutter; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.title.trim(), pad + f.winW / 2, pad + f.bar / 2, Math.max(10, f.winW - fs * 8));
    }
  }

  ctx.font = font; ctx.textBaseline = 'middle';
  const x0 = pad + f.inner + f.gutter, y0 = pad + f.bar + f.inner;
  lines.forEach((line, n) => {
    const y = y0 + n * f.lineH + f.lineH / 2;
    if (o.lineNumbers) {
      ctx.textAlign = 'right'; ctx.fillStyle = theme.gutter;
      ctx.fillText(String(n + 1), x0 - fs * 0.8, y);
    }
    ctx.textAlign = 'left';
    let x = x0;
    for (const t of line) { ctx.fillStyle = theme.colors[t.t]; ctx.fillText(t.v, x, y); x += ctx.measureText(t.v).width; }
  });
  return { w: c.width, h: c.height };
}
