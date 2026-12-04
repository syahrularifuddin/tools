// Draws the background, shadow, window chrome or device and the screenshot. Generic shapes only:
// no logos or copied artwork. Loaded with import() after a file is chosen.
import { makeCanvas, roundPath, type Source } from '../image-border/draw';
import { gradientLine, FONTS } from '../social-image-maker/logic';
import { barButtons, deviceLayout, scene, shadowFor, type Chrome, type R } from './logic';

export interface Studio {
  chrome: Chrome; dark: boolean; title: string; corner: number; padding: number; shadow: number;
  bg: 'gradient' | 'solid' | 'none'; bg1: string; bg2: string; angle: number;
}

const THEME = {
  light: { bar: '#e8e9ed', line: '#d0d3d9', text: '#4b5563', pill: '#ffffff', glyph: '#5b6270', body: '#e2e4e8', base: '#cfd2d8', groove: '#b9bdc4' },
  dark: { bar: '#2a2c31', line: '#3b3e45', text: '#c5c9d0', pill: '#1c1e22', glyph: '#b3b8c0', body: '#1a1b1e', base: '#3a3d42', groove: '#2b2d31' },
};
const DOTS = ['#ff5f57', '#febc2e', '#28c840'];

const path = (ctx: CanvasRenderingContext2D, b: R) => roundPath(ctx, b.x, b.y, b.w, b.h, b.r);

export function studio(src: Source, o: Studio): HTMLCanvasElement {
  const d = deviceLayout(o.chrome, src.width, src.height, o.corner);
  const sc = scene(d, o.padding);
  const { canvas, ctx } = makeCanvas(sc.W, sc.H);
  const t = o.dark ? THEME.dark : THEME.light;
  const u = d.u;

  if (o.bg !== 'none') {
    if (o.bg === 'gradient') {
      const g = gradientLine(sc.W, sc.H, o.angle);
      const grad = ctx.createLinearGradient(g.x0, g.y0, g.x1, g.y1);
      grad.addColorStop(0, o.bg1); grad.addColorStop(1, o.bg2);
      ctx.fillStyle = grad;
    } else ctx.fillStyle = o.bg1;
    ctx.fillRect(0, 0, sc.W, sc.H);
  }
  ctx.translate(sc.pad, sc.pad);

  // Shadow: cast by the body (and the laptop base), then the shapes are drawn on top without it.
  const sh = shadowFor(d, o.shadow);
  const bodyFill = o.chrome === 'phone' || o.chrome === 'laptop' ? (o.chrome === 'laptop' ? '#0e0f11' : t.body) : t.bar;
  ctx.save();
  if (sh.blur) { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = sh.blur; ctx.shadowOffsetY = sh.offsetY; }
  if (o.chrome === 'phone') {
    // side buttons stick out of the body
    ctx.fillStyle = t.body;
    const bw = d.body.x + 1, button = (x: number, y: number, h: number) => ctx.fillRect(x, y, bw, h);
    button(0, d.H * 0.18, d.H * 0.06); button(0, d.H * 0.27, d.H * 0.1); button(d.W - bw, d.H * 0.22, d.H * 0.12);
  }
  ctx.fillStyle = bodyFill;
  path(ctx, d.body);
  ctx.fill();
  if (d.base) { ctx.fillStyle = t.base; roundPath(ctx, d.base.x, d.base.y, d.base.w, d.base.h, d.base.r); ctx.fill(); }
  ctx.restore();

  // The screenshot itself, clipped to its screen shape (windows: to the body's rounded bottom).
  ctx.save();
  if (d.bar) { path(ctx, d.body); ctx.clip(); }
  path(ctx, d.screen);
  ctx.clip();
  ctx.drawImage(src.img, d.screen.x, d.screen.y, d.screen.w, d.screen.h);
  ctx.restore();

  if (d.bar) bar(ctx, o, d.W, d.bar, u, t);
  if (o.chrome === 'phone') {
    // a camera pill near the top edge of the screen (the long edge's start in landscape)
    const s = d.screen, portrait = s.h >= s.w;
    const pw = Math.min(s.w, s.h) * 0.28, ph = Math.min(s.w, s.h) * 0.075, m = Math.min(s.w, s.h) * 0.035;
    ctx.fillStyle = '#050505';
    if (portrait) roundPath(ctx, s.x + (s.w - pw) / 2, s.y + m, pw, ph, ph / 2);
    else roundPath(ctx, s.x + m, s.y + (s.h - pw) / 2, ph, pw, ph / 2);
    ctx.fill();
  }
  if (d.base) {
    const b = d.base, nw = d.body.w * 0.16, nh = Math.max(1, b.h * 0.4);
    ctx.fillStyle = t.groove;
    roundPath(ctx, b.x + (b.w - nw) / 2, b.y, nw, nh, nh / 2);
    ctx.fill();
  }
  return canvas;
}

function bar(ctx: CanvasRenderingContext2D, o: Studio, W: number, H: number, u: number, t: typeof THEME.light) {
  ctx.fillStyle = t.line;
  ctx.fillRect(0, H - Math.max(1, u / 8), W, Math.max(1, u / 8));
  const font = (px: number) => `500 ${px}px ${FONTS.sans}`;
  const buttons = barButtons(o.chrome, W, H, u);
  ctx.textBaseline = 'middle';
  if (o.chrome === 'windows') {
    ctx.strokeStyle = t.glyph;
    ctx.lineWidth = Math.max(1, u / 7);
    const g = u * 0.55;
    const [min, max, close] = buttons;
    ctx.beginPath();
    ctx.moveTo(min.x - g, min.y); ctx.lineTo(min.x + g, min.y);
    ctx.rect(max.x - g, max.y - g, 2 * g, 2 * g);
    ctx.moveTo(close.x - g, close.y - g); ctx.lineTo(close.x + g, close.y + g);
    ctx.moveTo(close.x + g, close.y - g); ctx.lineTo(close.x - g, close.y + g);
    ctx.stroke();
    if (o.title) text(ctx, o.title, 1.4 * u, H / 2, buttons[0].x - 3.6 * u, font(1.1 * u), t.text, 'left');
    return;
  }
  buttons.forEach((p, i) => {
    ctx.fillStyle = o.chrome === 'macos' ? DOTS[i] : t.line;
    ctx.beginPath(); ctx.arc(p.x, p.y, 0.6 * u, 0, Math.PI * 2); ctx.fill();
  });
  if (o.chrome === 'macos') {
    if (o.title) text(ctx, o.title, W / 2, H / 2, W - 16 * u, font(1.1 * u), t.text, 'center');
    return;
  }
  // browser: back/forward chevrons and an address field
  ctx.strokeStyle = t.glyph;
  ctx.lineWidth = Math.max(1, u / 6);
  const cy = H / 2, c = u * 0.45;
  ctx.beginPath();
  // tip at x + dir·c/2, arms at x − dir·c/2: dir -1 is "<" (back), 1 is ">" (forward)
  for (const [x, dir] of [[7.6 * u, -1], [9.8 * u, 1]]) { ctx.moveTo(x - dir * c / 2, cy - c); ctx.lineTo(x + dir * c / 2, cy); ctx.lineTo(x - dir * c / 2, cy + c); }
  ctx.stroke();
  const px = 12 * u, pw = W - px - 2 * u, ph = H * 0.56;
  if (pw > 4 * u) {
    ctx.fillStyle = t.pill;
    roundPath(ctx, px, (H - ph) / 2, pw, ph, ph / 2);
    ctx.fill();
    if (o.title) text(ctx, o.title, px + ph / 2, cy, pw - ph, font(1.05 * u), t.text, 'left');
  }
}

/** One line of text, shortened with an ellipsis to fit `max` px. */
function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, font: string, color: string, align: CanvasTextAlign) {
  if (max <= 0) return;
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
  let out = s;
  while (out.length > 1 && ctx.measureText(out).width > max) out = out.slice(0, -2) + '…';
  if (ctx.measureText(out).width <= max) ctx.fillText(out, x, y);
}
