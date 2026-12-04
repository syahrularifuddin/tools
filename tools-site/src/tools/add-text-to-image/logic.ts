// Text on images: placement, wrapping, fit-to-box, caption bar and watermark tiling. Pure; text width
// comes from a `measure` callback so the canvas stays in paint.ts.
import { wrapText } from '../social-image-maker/logic';

export type { Mode, State } from './state';
export type Measure = (s: string, px: number) => number;

/** Nine positions: row (t/m/b) + column (l/c/r), and each one's position as fractions 0..1 of the free space. */
export const ANCHORS: { value: string; label: string; fx: number; fy: number }[] = [
  { value: 'tl', label: 'Top left', fx: 0, fy: 0 }, { value: 'tc', label: 'Top centre', fx: 0.5, fy: 0 }, { value: 'tr', label: 'Top right', fx: 1, fy: 0 },
  { value: 'ml', label: 'Middle left', fx: 0, fy: 0.5 }, { value: 'mc', label: 'Centre', fx: 0.5, fy: 0.5 }, { value: 'mr', label: 'Middle right', fx: 1, fy: 0.5 },
  { value: 'bl', label: 'Bottom left', fx: 0, fy: 1 }, { value: 'bc', label: 'Bottom centre', fx: 0.5, fy: 1 }, { value: 'br', label: 'Bottom right', fx: 1, fy: 1 },
];

/**
 * Top-left corner of a bw × bh box in W × H, `margin` px from the edges: fx = 0 touches the left
 * margin, 0.5 centres, 1 touches the right margin (same for fy, top to bottom). Whole pixels.
 */
export function place(fx: number, fy: number, W: number, H: number, bw: number, bh: number, margin: number) {
  const f = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5);
  const m = Number.isFinite(margin) ? Math.max(0, margin) : 0;
  return { x: Math.round(m + f(fx) * (W - bw - 2 * m)), y: Math.round(m + f(fy) * (H - bh - 2 * m)) };
}

/** Box position for one of the nine anchors (centre for an unknown one). */
export function anchorPos(anchor: string, W: number, H: number, bw: number, bh: number, margin: number) {
  const a = ANCHORS.find((x) => x.value === anchor) ?? ANCHORS[4];
  return place(a.fx, a.fy, W, H, bw, bh, margin);
}

export interface Block { lines: string[]; size: number; lineHeight: number; w: number; h: number }

/** Wrap text at `px` into lines no wider than maxW (blank text gives no lines). */
export function textBlock(text: string, maxW: number, px: number, measure: Measure, lh = 1.2): Block {
  const size = Math.max(1, px);
  const lines = text.trim() ? wrapText(text.replace(/\s+$/, ''), Math.max(1, maxW), (s) => measure(s, size)) : [];
  const lineHeight = Math.round(size * lh);
  return { lines, size, lineHeight, w: Math.max(0, ...lines.map((l) => Math.ceil(measure(l, size)))), h: lines.length * lineHeight };
}

/** Largest size from startPx down to minPx (×0.92 per step) whose wrapped block fits maxH and maxLines. */
export function fitLines(text: string, maxW: number, maxH: number, measure: Measure, startPx: number, minPx: number, maxLines = 3, lh = 1.15): Block {
  const min = Math.max(1, Math.min(minPx, startPx));
  let px = Math.max(min, startPx);
  for (;;) {
    const b = textBlock(text, maxW, px, measure, lh);
    if ((b.h <= maxH && b.lines.length <= maxLines) || px <= min) return b;
    px = Math.max(min, Math.floor(px * 0.92));
  }
}

/** Caption bar: text wrapped inside `pad` on each side; the bar is the text plus pad above and below. */
export function captionLayout(text: string, W: number, imageH: number, px: number, pad: number, measure: Measure) {
  const p = Math.max(0, Math.round(pad));
  const block = textBlock(text, W - 2 * p, px, measure, 1.3);
  const barH = block.lines.length ? block.h + 2 * p : 0;
  return { block, barH, H: imageH + barH, pad: p };
}

/**
 * Centres of watermark tiles (tw × th, rotated by angleDeg) on a lattice centred on the canvas,
 * `gap` px apart along the rotated axes. Only tiles whose rotated bounding box overlaps W × H are kept.
 */
export function tilePositions(W: number, H: number, tw: number, th: number, gap: number, angleDeg: number): { x: number; y: number }[] {
  if (!(W > 0 && H > 0 && tw > 0 && th > 0)) return [];
  const a = ((Number.isFinite(angleDeg) ? angleDeg : 0) * Math.PI) / 180;
  const snap = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);
  const c = snap(Math.cos(a)), s = snap(Math.sin(a));
  const ex = (tw * Math.abs(c) + th * Math.abs(s)) / 2, ey = (tw * Math.abs(s) + th * Math.abs(c)) / 2;
  const D = Math.hypot(W, H) + Math.max(tw, th);
  // ponytail: steps have a floor of D/150 so tiny tiles can't make the loop explode (~90k candidates max).
  const g = Math.max(0, Number.isFinite(gap) ? gap : 0);
  const su = Math.max(tw + g, D / 150), sv = Math.max(th + g, D / 150);
  const nu = Math.ceil(D / 2 / su) + 1, nv = Math.ceil(D / 2 / sv) + 1;
  const out: { x: number; y: number }[] = [];
  for (let j = -nv; j <= nv; j++) {
    for (let i = -nu; i <= nu; i++) {
      const u = i * su, v = j * sv;
      const x = W / 2 + u * c - v * s, y = H / 2 + u * s + v * c;
      if (x + ex > 0 && x - ex < W && y + ey > 0 && y - ey < H) out.push({ x, y });
    }
  }
  return out;
}

