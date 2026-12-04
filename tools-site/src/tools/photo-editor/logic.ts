// Photo editor document: geometry, adjustments, one filter and annotation objects, kept as plain
// data so edits are non-destructive and undo is a stack of documents. Pure: no DOM.
//
// Coordinates: annotations and the crop live in "oriented" full-size pixels, i.e. the source after
// rotation and flips but before the crop. The export draws them offset by the crop's corner.
import type { Rect } from '../image-effects/ops';
import type { Params } from '../image-effects/effects';

export type Kind = 'rect' | 'ellipse' | 'line' | 'arrow' | 'pen' | 'text';
export interface Obj {
  id: number; kind: Kind;
  /** x, y pairs: two corners for rect/ellipse, ends for line/arrow, the path for pen, the centre for text. */
  pts: number[];
  color: string; width: number;
  /** Shapes: filled. Text: dark/light outline behind the letters. */
  fill: boolean;
  text: string; size: number; font: string;
}

export const ADJUST = [
  { key: 'exposure', label: 'Exposure', min: -100 }, { key: 'brightness', label: 'Brightness', min: -100 },
  { key: 'contrast', label: 'Contrast', min: -100 }, { key: 'highlights', label: 'Highlights', min: -100 },
  { key: 'shadows', label: 'Shadows', min: -100 }, { key: 'saturation', label: 'Saturation', min: -100 },
  { key: 'temperature', label: 'Temperature', min: -100 }, { key: 'tint', label: 'Tint', min: -100 },
  { key: 'vignette', label: 'Vignette', min: 0 },
] as const;
export type AdjKey = (typeof ADJUST)[number]['key'];

export interface Doc {
  rot: number; flipH: boolean; flipV: boolean;
  crop: Rect | null;
  adj: Record<AdjKey, number>;
  filter: string; params: Params; strength: number;
  objects: Obj[];
}

export const blankDoc = (): Doc => ({
  rot: 0, flipH: false, flipV: false, crop: null,
  adj: Object.fromEntries(ADJUST.map((a) => [a.key, 0])) as Record<AdjKey, number>,
  filter: '', params: {}, strength: 100, objects: [],
});

/* ---------------- Geometry ---------------- */

const quarters = (rot: number) => ((Math.round(rot / 90) % 4) + 4) % 4;

/** Size after rotation, before the crop. */
export const oriented = (W: number, H: number, rot: number) => (quarters(rot) % 2 ? { w: H, h: W } : { w: W, h: H });

/** Final image size (what the export will be). */
export function outSize(d: Doc, W: number, H: number): { w: number; h: number } {
  return d.crop ? { w: d.crop.w, h: d.crop.h } : oriented(W, H, d.rot);
}

/** Normalised rectangle through two points. */
export const span = (x1: number, y1: number, x2: number, y2: number): Rect =>
  ({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) });

/**
 * Oriented point → source point. The source is flipped first, then turned clockwise (that is how
 * image-convert's render() draws it), so undo the quarter turns, then the flips.
 */
export function toSourcePt(x: number, y: number, W: number, H: number, g: Pick<Doc, 'rot' | 'flipH' | 'flipV'>): [number, number] {
  let { w, h } = oriented(W, H, g.rot);
  for (let i = 0; i < quarters(g.rot); i++) { [x, y] = [y, w - x]; [w, h] = [h, w]; }
  return [g.flipH ? W - x : x, g.flipV ? H - y : y];
}

/** Oriented rectangle (e.g. the crop) → the matching rectangle of the source. */
export function toSource(r: Rect, W: number, H: number, g: Pick<Doc, 'rot' | 'flipH' | 'flipV'>): Rect {
  const [x1, y1] = toSourcePt(r.x, r.y, W, H, g), [x2, y2] = toSourcePt(r.x + r.w, r.y + r.h, W, H, g);
  return span(x1, y1, x2, y2);
}

const mapPts = (pts: number[], f: (x: number, y: number) => [number, number]) => {
  const out: number[] = [];
  for (let i = 0; i + 1 < pts.length; i += 2) out.push(...f(pts[i], pts[i + 1]));
  return out;
};
const mapRect = (r: Rect | null, f: (x: number, y: number) => [number, number]): Rect | null => {
  if (!r) return null;
  const [x1, y1] = f(r.x, r.y), [x2, y2] = f(r.x + r.w, r.y + r.h);
  return span(x1, y1, x2, y2);
};
function mapDoc(d: Doc, f: (x: number, y: number) => [number, number]): Pick<Doc, 'crop' | 'objects'> {
  return { crop: mapRect(d.crop, f), objects: d.objects.map((o) => ({ ...o, pts: mapPts(o.pts, f) })) };
}

/** Quarter turn (1 = clockwise, -1 = anticlockwise); the crop and annotations turn with the photo. */
export function rotateDoc(d: Doc, W: number, H: number, dir: 1 | -1): Doc {
  let out = d;
  for (let i = 0; i < (dir === 1 ? 1 : 3); i++) {
    const { h } = oriented(W, H, out.rot);
    out = { ...out, ...mapDoc(out, (x, y) => [h - y, x]), rot: (quarters(out.rot) + 1) * 90 % 360 };
  }
  return out;
}

/** Mirror what is on screen. On a quarter-turned photo a visible horizontal flip is a vertical flip of the source. */
export function flipDoc(d: Doc, W: number, H: number, axis: 'h' | 'v'): Doc {
  const { w, h } = oriented(W, H, d.rot);
  const srcH = (axis === 'h') !== (quarters(d.rot) % 2 === 1);
  const f = (x: number, y: number): [number, number] => (axis === 'h' ? [w - x, y] : [x, h - y]);
  return { ...d, ...mapDoc(d, f), flipH: srcH ? !d.flipH : d.flipH, flipV: srcH ? d.flipV : !d.flipV };
}

/* ---------------- Annotation objects ---------------- */

/** Box of a text object, estimated from its size (average glyph ≈ 0.6 em); centred on its point. */
export function textBox(o: Pick<Obj, 'pts' | 'text' | 'size'>): Rect {
  const lines = (o.text || ' ').split('\n');
  const w = Math.max(...lines.map((l) => l.length), 1) * o.size * 0.6, h = lines.length * o.size * 1.2;
  return { x: o.pts[0] - w / 2, y: o.pts[1] - h / 2, w, h };
}

export function bbox(o: Obj): Rect {
  if (o.kind === 'text') return textBox(o);
  const xs = o.pts.filter((_, i) => i % 2 === 0), ys = o.pts.filter((_, i) => i % 2 === 1);
  const pad = o.kind === 'arrow' ? o.width * 2 : o.width / 2;
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

/** Distance from (px, py) to the segment a–b. */
export function distSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const t = L ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Whether (x, y) touches the object; `tol` is extra slack in image pixels. Outlines only count near the line. */
export function hit(o: Obj, x: number, y: number, tol: number): boolean {
  const m = tol + o.width / 2;
  if (o.kind === 'text') {
    const b = textBox(o);
    return x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
  }
  if (o.kind === 'rect') {
    const r = span(o.pts[0], o.pts[1], o.pts[2], o.pts[3]);
    const inOuter = x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;
    const inInner = x > r.x + m && x < r.x + r.w - m && y > r.y + m && y < r.y + r.h - m;
    return inOuter && (o.fill || !inInner);
  }
  if (o.kind === 'ellipse') {
    const r = span(o.pts[0], o.pts[1], o.pts[2], o.pts[3]);
    const rx = r.w / 2, ry = r.h / 2, cx = r.x + rx, cy = r.y + ry;
    if (rx < 1 || ry < 1) return distSeg(x, y, o.pts[0], o.pts[1], o.pts[2], o.pts[3]) <= m;
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry), near = Math.abs(d - 1) * Math.min(rx, ry) <= m;
    return near || (o.fill && d <= 1);
  }
  const p = o.pts;
  if (p.length < 4) return p.length === 2 && Math.hypot(x - p[0], y - p[1]) <= m;
  for (let i = 0; i + 3 < p.length; i += 2) if (distSeg(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= m) return true;
  return false;
}

/** Index of the topmost object under the point, or -1. */
export function hitTest(objs: Obj[], x: number, y: number, tol: number): number {
  for (let i = objs.length - 1; i >= 0; i--) if (hit(objs[i], x, y, tol)) return i;
  return -1;
}

export const moveObj = (o: Obj, dx: number, dy: number): Obj => ({ ...o, pts: o.pts.map((v, i) => v + (i % 2 ? dy : dx)) });

/** Keyboard resize: two-point shapes move their second point; text grows with dy (down = larger); pen strokes stay. */
export function resizeObj(o: Obj, dx: number, dy: number): Obj {
  if (o.kind === 'text') return { ...o, size: Math.max(4, o.size + dy) };
  if (o.kind === 'pen') return o;
  return { ...o, pts: [o.pts[0], o.pts[1], o.pts[2] + dx, o.pts[3] + dy] };
}

/** A new shape or text centred at (cx, cy), `s` px across (keyboard "Add" and a click without a drag). */
export function shapeAt(kind: Kind, cx: number, cy: number, s: number): number[] {
  const r = s / 2;
  if (kind === 'text') return [cx, cy];
  if (kind === 'line' || kind === 'arrow') return [cx - r, cy, cx + r, cy];
  if (kind === 'pen') return [cx - r, cy, cx, cy - r / 2, cx + r, cy];
  return [cx - r, cy - r * 0.75, cx + r, cy + r * 0.75];
}

/* ---------------- Pixel pipeline ---------------- */

export type Step =
  | { op: 'exposure' | 'brightness' | 'contrast' | 'saturation' | 'temperature' | 'tint' | 'vignette'; v: number }
  | { op: 'tones'; shadows: number; highlights: number }
  | { op: 'effect'; id: string; params: Params; strength: number };

/**
 * The pixel steps for a document, in the order they run: light (exposure, brightness, contrast,
 * highlights/shadows), then colour (saturation, temperature, tint), then the filter, then the
 * vignette on top. Sliders at 0 add nothing. Slider units (−100…100) map to each op's range.
 */
export function pixelSteps(d: Doc): Step[] {
  const a = d.adj, n = (k: AdjKey) => (Number.isFinite(a[k]) ? Math.min(100, Math.max(-100, a[k])) : 0);
  const out: Step[] = [];
  if (n('exposure')) out.push({ op: 'exposure', v: n('exposure') / 50 });         // ±2 stops
  if (n('brightness')) out.push({ op: 'brightness', v: n('brightness') / 250 });  // ±0.4 (±102 levels)
  if (n('contrast')) out.push({ op: 'contrast', v: n('contrast') / 200 });        // ×0.5 … ×2
  if (n('highlights') || n('shadows')) out.push({ op: 'tones', shadows: n('shadows') / 100, highlights: n('highlights') / 100 });
  if (n('saturation')) out.push({ op: 'saturation', v: n('saturation') / 100 });
  if (n('temperature')) out.push({ op: 'temperature', v: n('temperature') / 100 });
  if (n('tint')) out.push({ op: 'tint', v: n('tint') / 100 });
  if (d.filter && d.strength > 0) out.push({ op: 'effect', id: d.filter, params: d.params, strength: d.strength });
  if (n('vignette') > 0) out.push({ op: 'vignette', v: n('vignette') / 100 });
  return out;
}

/* ---------------- Undo / redo ---------------- */

export interface History { past: Doc[]; present: Doc; future: Doc[]; key: string }
export const LIMIT = 100;
export const history = (d: Doc): History => ({ past: [], present: d, future: [], key: '' });

/**
 * Record a new document. Commits with the same non-empty `key` in a row (one slider drag, a run
 * of arrow-key nudges) merge into a single undo step; `endGesture` starts a new one.
 */
export function commit(h: History, d: Doc, key = ''): History {
  if (d === h.present) return h;
  if (key && key === h.key) return { ...h, present: d, future: [] };
  return { past: [...h.past, h.present].slice(-LIMIT), present: d, future: [], key };
}
export const endGesture = (h: History): History => (h.key ? { ...h, key: '' } : h);
export function undo(h: History): History {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], key: '' };
}
export function redo(h: History): History {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), key: '' };
}

/* ---------------- Export ---------------- */

export type Format = 'png' | 'jpeg' | 'webp';
/** "auto" keeps PNG, JPEG and WebP; anything else (GIF, BMP, SVG…) becomes PNG. */
export function exportFormat(choice: string, input: string): Format {
  const c = choice === 'auto' ? input : choice;
  return c === 'jpeg' || c === 'webp' ? c : 'png';
}

const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);
const NAMES: Record<Kind, [string, string]> = {
  rect: ['rectangle', 'rectangles'], ellipse: ['ellipse', 'ellipses'], line: ['line', 'lines'],
  arrow: ['arrow', 'arrows'], pen: ['drawing', 'drawings'], text: ['text', 'texts'],
};
export const kindName = (k: Kind) => NAMES[k][0];

/** Plain-language list of what the document changes ("Brightness +40", "Cropped to 800 × 600"…). */
export function summary(d: Doc, W: number, H: number, filterName = d.filter): string[] {
  const out: string[] = [];
  const turn = quarters(d.rot) * 90;
  if (turn) out.push(`Rotated ${turn}°`);
  if (d.flipH || d.flipV) out.push(d.flipH && d.flipV ? 'Flipped both ways' : d.flipH ? 'Flipped horizontally' : 'Flipped vertically');
  const o = oriented(W, H, d.rot);
  if (d.crop && (d.crop.w !== o.w || d.crop.h !== o.h)) out.push(`Cropped to ${d.crop.w} × ${d.crop.h}`);
  for (const a of ADJUST) if (d.adj[a.key]) out.push(`${a.label} ${signed(d.adj[a.key])}`);
  if (d.filter) out.push(`${filterName}${d.strength < 100 ? ` ${d.strength} %` : ''}`);
  const counts = new Map<Kind, number>();
  for (const ob of d.objects) counts.set(ob.kind, (counts.get(ob.kind) ?? 0) + 1);
  for (const [k, n] of counts) out.push(`${n} ${NAMES[k][n === 1 ? 0 : 1]}`);
  return out;
}
