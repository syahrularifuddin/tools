// Draws the social image on a canvas. Loaded after the page, so the first paint ships only the form.
import { parseNum } from '../../lib/num';
import { FONTS, contentBox, coverRect, fitText, gradientLine, textUnit } from './logic';
export { canvasToBlob, downloadFiles, fmtBytes, loadBitmap } from '../../lib/files';

/** The tool's settings the drawing reads (strings as typed in the form). */
export interface Style {
  bgType: string; bg1: string; bg2: string; angle: string; overlay: string; padding: string; bar: boolean;
  font: string; textScale: string; title: string; subtitle: string; footer: string; align: string; fg: string; accent: string;
}

export function drawSocial(c: HTMLCanvasElement, d: { w: number; h: number; safe?: { w: number; h: number } }, s: Style, photo: ImageBitmap | null): void {
  const { w, h } = d;
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  if (s.bgType === 'solid') ctx.fillStyle = s.bg1;
  else {
    const angle = parseNum(s.angle);
    const g = s.bgType === 'radial'
      ? ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
      : (({ x0, y0, x1, y1 }) => ctx.createLinearGradient(x0, y0, x1, y1))(gradientLine(w, h, Number.isFinite(angle) ? angle : 135));
    g.addColorStop(0, s.bg1); g.addColorStop(1, s.bg2);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, w, h);
  if (photo) {
    const r = coverRect(photo.width, photo.height, w, h);
    ctx.drawImage(photo, r.sx, r.sy, r.sw, r.sh, 0, 0, w, h);
    const o = Math.min(90, Math.max(0, parseNum(s.overlay) || 0)) / 100;
    ctx.fillStyle = `rgba(0,0,0,${o})`;
    ctx.fillRect(0, 0, w, h);
  }

  const pad = Math.min(30, Math.max(0, parseNum(s.padding) || 0)) / 100;
  const box = contentBox(w, h, pad, d.safe);
  const unit = textUnit(box);
  const barH = s.bar ? Math.max(2, Math.round(8 * unit)) : 0;
  const barSpace = s.bar ? barH * 4 : 0;
  const fam = FONTS[s.font] ?? FONTS.sans;
  const weight = { title: 700, subtitle: 400, footer: 600 } as const;
  const font = (px: number, role: keyof typeof weight) => `${weight[role]} ${px}px ${fam}`;
  const scale = Math.min(200, Math.max(30, parseNum(s.textScale) || 100)) / 100;
  const L = fitText({ title: s.title, subtitle: s.subtitle, footer: s.footer }, { w: box.w, h: Math.max(1, box.h - barSpace) },
    (t, px, role) => { ctx.font = font(px, role); return ctx.measureText(t).width; }, scale);

  const center = s.align === 'center';
  const x = center ? box.x + box.w / 2 : box.x;
  ctx.textAlign = center ? 'center' : 'left';
  ctx.textBaseline = 'top';
  const footerH = L.footer.lines.length * L.footer.lineHeight;
  const mainH = L.title.lines.length * L.title.lineHeight + (L.subtitle.lines.length ? L.gap + L.subtitle.lines.length * L.subtitle.lineHeight : 0) + barSpace;
  const mainBottom = box.y + box.h - (footerH ? footerH + L.gap * 2 : 0);
  let y = box.y + Math.max(0, (mainBottom - box.y - mainH) / 2);

  if (s.bar) {
    const bw = barH * 9;
    ctx.fillStyle = s.accent;
    ctx.fillRect(center ? x - bw / 2 : x, y, bw, barH);
    y += barSpace;
  }
  const lines = (b: typeof L.title, role: keyof typeof weight, colour: string, alpha: number) => {
    ctx.font = font(b.size, role); ctx.fillStyle = colour; ctx.globalAlpha = alpha;
    for (const line of b.lines) { ctx.fillText(line, x, y + (b.lineHeight - b.size) / 2); y += b.lineHeight; }
    ctx.globalAlpha = 1;
  };
  lines(L.title, 'title', s.fg, 1);
  if (L.subtitle.lines.length) { y += L.gap; lines(L.subtitle, 'subtitle', s.fg, 0.86); }
  if (footerH) { y = box.y + box.h - footerH; lines(L.footer, 'footer', s.accent, 1); }
}
