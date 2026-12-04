// Layout maths for combining images: stitch top to bottom or side by side, grids and contact sheets.
// Pure: sizes in, rectangles out (whole pixels). Drawing happens in View.svelte.
import type { Rect } from '../image-resize/logic';
import { coverRect } from '../social-image-maker/logic';
import { MAX_PIXELS } from '../image-convert/formats';

/** Most images one combine or contact sheet takes (they are shrunk to share the output's pixel budget). */
export const MAX_ITEMS = 100;

export type Mode = 'vertical' | 'horizontal' | 'grid' | 'sheet';
export type Align = 'start' | 'center' | 'end';
export interface Size { w: number; h: number }
/** Where image `i` goes (dest) and, for a cover fit, which part of it (crop, source pixels). */
export interface Tile { i: number; x: number; y: number; w: number; h: number; crop?: Rect }
/** A filename label under a contact sheet cell: text box top-left and width, font size. */
export interface Label { i: number; x: number; y: number; w: number; size: number }
export interface Layout { W: number; H: number; tiles: Tile[]; labels: Label[] }

export interface Options {
  mode: Mode;
  match: boolean;           // vertical/horizontal: scale to the first image's width/height
  align: Align;             // vertical/horizontal without match
  cols: number;             // grid/sheet
  fit: 'contain' | 'cover'; // grid
  cell: number;             // sheet: thumbnail box side
  labels: boolean;          // sheet: filename under each thumbnail
  gap: number;
  pad: number;
}

/** Whole number in [lo, hi]; junk becomes `def`. */
export const int = (v: number, lo: number, hi: number, def: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def);

/** Largest w × h box with the image's ratio inside bw × bh, centred (CSS object-fit: contain). */
export function fitContain(iw: number, ih: number, bw: number, bh: number): Rect {
  const k = Math.min(bw / iw, bh / ih);
  const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
  return { x: Math.round((bw - w) / 2), y: Math.round((bh - h) / 2), w, h };
}

const share = (a: Align) => (a === 'center' ? 0.5 : a === 'end' ? 1 : 0);

function stack(sizes: Size[], o: Options): Layout {
  const v = o.mode === 'vertical';
  // "along" is the stacking direction, "across" the other one.
  const across = (s: Size) => (v ? s.w : s.h), along = (s: Size) => (v ? s.h : s.w);
  const T = o.match ? across(sizes[0]) : Math.max(...sizes.map(across));
  let pos = o.pad;
  const tiles = sizes.map((s, i) => {
    const a = o.match ? T : across(s);
    const l = o.match ? Math.max(1, Math.round((along(s) * T) / across(s))) : along(s);
    const off = o.pad + Math.round((T - a) * share(o.align));
    const t = v ? { i, x: off, y: pos, w: a, h: l } : { i, x: pos, y: off, w: l, h: a };
    pos += l + o.gap;
    return t;
  });
  const len = pos - o.gap + o.pad, wide = T + 2 * o.pad;
  return { W: v ? wide : len, H: v ? len : wide, tiles, labels: [] };
}

function grid(sizes: Size[], o: Options, cw: number, ch: number, labelH: number): Layout {
  const cols = Math.min(o.cols, sizes.length), rows = Math.ceil(sizes.length / cols);
  const tiles: Tile[] = [], labels: Label[] = [];
  sizes.forEach((s, i) => {
    const x = o.pad + (i % cols) * (cw + o.gap), y = o.pad + Math.floor(i / cols) * (ch + labelH + o.gap);
    if (o.mode === 'grid' && o.fit === 'cover') {
      const c = coverRect(s.w, s.h, cw, ch);
      tiles.push({ i, x, y, w: cw, h: ch, crop: { x: Math.round(c.sx), y: Math.round(c.sy), w: Math.max(1, Math.round(c.sw)), h: Math.max(1, Math.round(c.sh)) } });
    } else {
      const f = fitContain(s.w, s.h, cw, ch);
      tiles.push({ i, x: x + f.x, y: y + f.y, w: f.w, h: f.h });
    }
    if (labelH) labels.push({ i, x, y: y + ch, w: cw, size: labelSize(cw) });
  });
  return { W: cols * cw + (cols - 1) * o.gap + 2 * o.pad, H: rows * (ch + labelH) + (rows - 1) * o.gap + 2 * o.pad, tiles, labels };
}

/** Label font size for a contact sheet cell (≥ 10 px) and the strip it sits in. */
export const labelSize = (cell: number) => Math.max(10, Math.round(cell / 14));
export const labelStrip = (cell: number) => Math.round(labelSize(cell) * 1.8);

/** Contact sheet: square cells of `cell` px, each image contained, optional label strip under each. */
export function sheetLayout(sizes: Size[], o: Options): Layout {
  return grid(sizes, o, o.cell, o.cell, o.labels ? labelStrip(o.cell) : 0);
}

/** Layout for any mode. Grid cells take the first image's size. Empty input gives an empty 0 × 0 layout. */
export function combineLayout(sizes: Size[], opts: Options): Layout {
  if (!sizes.length) return { W: 0, H: 0, tiles: [], labels: [] };
  const o: Options = {
    ...opts, gap: int(opts.gap, 0, 2000, 0), pad: int(opts.pad, 0, 2000, 0),
    cols: int(opts.cols, 1, 100, 1), cell: int(opts.cell, 16, 4096, 200),
  };
  if (o.mode === 'sheet') return sheetLayout(sizes, o);
  if (o.mode === 'grid') return grid(sizes, o, sizes[0].w, sizes[0].h, 0);
  return stack(sizes, o);
}

/** Scale factor (≤ 1) that keeps a W × H canvas within `maxSide` per side and `maxPixels` in total. */
export function limitScale(W: number, H: number, maxSide = 32767, maxPixels = MAX_PIXELS): number {
  if (!(W > 0 && H > 0)) return 1;
  return Math.min(1, maxSide / W, maxSide / H, Math.sqrt(maxPixels / (W * H)));
}

/** Every rectangle of a layout multiplied by k (crops are source pixels and stay). */
export function scaleLayout(l: Layout, k: number): Layout {
  if (k === 1) return l;
  const r = (n: number) => Math.round(n * k), r1 = (n: number) => Math.max(1, r(n));
  return {
    W: r1(l.W), H: r1(l.H),
    tiles: l.tiles.map((t) => ({ ...t, x: r(t.x), y: r(t.y), w: r1(t.w), h: r1(t.h) })),
    labels: l.labels.map((t) => ({ ...t, x: r(t.x), y: r(t.y), w: r1(t.w), size: Math.max(1, r(t.size)) })),
  };
}

/** Shorten text with "…" until `measure` says it fits in maxW. Empty string if not even "…" fits. */
export function ellipsize(text: string, maxW: number, measure: (s: string) => number): string {
  if (measure(text) <= maxW) return text;
  const chars = [...text];
  let lo = 0, hi = chars.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(chars.slice(0, mid).join('') + '…') <= maxW) lo = mid; else hi = mid - 1;
  }
  const out = chars.slice(0, lo).join('').trimEnd() + '…';
  return measure(out) <= maxW ? out : '';
}

/** Dark or light text for a background colour (#rrggbb), by relative luminance. */
export function textOn(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#1f2329';
  const n = parseInt(m[1], 16);
  const lin = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.4 ? '#1f2329' : '#f5f6f8';
}
