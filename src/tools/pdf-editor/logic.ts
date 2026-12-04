// The PDF editing engine behind pdf-editor, pdf-annotate, pdf-sign and pdf-studio (presets pick a
// mode). Pure: page list, overlay objects, coordinate transforms, hit-testing, undo/redo, signature
// trimming and form-field edits. Drawing into the PDF is in ./flatten.ts; the UI in ./View.svelte.
//
// Coordinates. Objects live in "view" points: the source page as pdf.js shows it at scale 1 (its own
// /Rotate applied, before any rotation added in the editor), origin top-left, y down. Rotating a page
// in the editor turns the page and its objects together, so objects never need converting.
// Lines and arrows run from (x, y) to (x + w, y + h); every other kind is a box with w, h ≥ 0.
import { distSeg } from '../photo-editor/logic';
import { addRotation, type Plan, type Rotation } from '../pdf-organizer/logic';
import { wrapText } from '../text-to-pdf/logic';

export type Mode = 'editor' | 'annotate' | 'sign' | 'studio';
export type Kind =
  | 'text' | 'image' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'whiteout'
  | 'highlight' | 'underline' | 'strike' | 'pen' | 'note' | 'signature';
export type Tool = Kind | 'select';
export type Font = 'helvetica' | 'times' | 'courier';

export const TOOL_NAMES: Record<Tool, string> = {
  select: 'Select', text: 'Text', image: 'Image', rect: 'Rectangle', ellipse: 'Ellipse', line: 'Line', arrow: 'Arrow',
  whiteout: 'Whiteout', highlight: 'Highlight', underline: 'Underline', strike: 'Strikethrough', pen: 'Freehand',
  note: 'Note', signature: 'Signature',
};
export const FONT_NAMES: Record<Font, string> = { helvetica: 'Helvetica', times: 'Times', courier: 'Courier' };
export const asFont = (v: string): Font => (v in FONT_NAMES ? (v as Font) : 'helvetica');
/** Screen fonts with the same metrics as the PDF standard fonts. */
export const FONT_CSS: Record<Font, string> = {
  helvetica: 'Helvetica, Arial, sans-serif', times: '"Times New Roman", Times, serif', courier: '"Courier New", Courier, monospace',
};

const EDIT: Kind[] = ['text', 'image', 'rect', 'ellipse', 'line', 'arrow', 'whiteout'];
const ANNOTATE: Kind[] = ['highlight', 'underline', 'strike', 'pen', 'note'];
export interface ModeInfo { tools: Kind[]; first: Kind; pageOps: boolean; forms: boolean; watermark: boolean; suffix: string; noun: string }
export const MODES: Record<Mode, ModeInfo> = {
  editor: { tools: EDIT, first: 'text', pageOps: true, forms: true, watermark: false, suffix: 'edited', noun: 'edit' },
  annotate: { tools: ANNOTATE, first: 'highlight', pageOps: false, forms: false, watermark: false, suffix: 'annotated', noun: 'annotation' },
  sign: { tools: ['signature', 'text'], first: 'signature', pageOps: false, forms: false, watermark: false, suffix: 'signed', noun: 'item' },
  studio: { tools: [...EDIT, ...ANNOTATE, 'signature'], first: 'text', pageOps: true, forms: true, watermark: true, suffix: 'edited', noun: 'edit' },
};
export const asMode = (v: string): Mode => (v in MODES ? (v as Mode) : 'editor');

export interface Size { width: number; height: number }
/** A page of the output. `src` is the 1-based source page (null: a blank page); `size` is its view size. */
export interface PageItem { id: number; src: number | null; rotate: Rotation; size: Size }
export interface Obj {
  id: number; page: number; kind: Kind;
  x: number; y: number; w: number; h: number;
  color: string; width: number;
  /** Freehand: x, y pairs as fractions (0..1) of the box, so moving and resizing only change the box. */
  pts?: number[];
  text?: string; size?: number; font?: Font;
  /** Image and signature: key into the in-memory image store. */
  img?: number;
}
export interface Doc { pages: PageItem[]; objs: Obj[] }

export const isLine = (k: Kind) => k === 'line' || k === 'arrow';
/** Kinds placed with a click (then the tool returns to Select); the others are drawn by dragging. */
export const PLACED = new Set<Kind>(['text', 'note', 'image', 'signature']);
export const hasStroke = (k: Kind) => ['rect', 'ellipse', 'line', 'arrow', 'pen', 'underline', 'strike'].includes(k);
export const hasText = (k: Kind) => k === 'text' || k === 'note';
export const hasColor = (k: Kind) => k !== 'whiteout' && k !== 'image' && k !== 'signature';
export const keepsAspect = (k: Kind) => k === 'image' || k === 'signature';
export const MIN = 4;
export const LINE_HEIGHT = 1.2;
/** Text baseline below the top of its line, as a fraction of the font size (same on screen and in the PDF). */
export const ASCENT = 0.8;
export const NOTE_PAD = 6;
export const HIGHLIGHT_ALPHA = 0.45;

/* ---------------- Coordinates ---------------- */

const quarter = (rot: number) => ((Math.round(rot / 90) % 4) + 4) % 4;

/** Size of a page on screen once the editor's rotation is applied. */
export const dispSize = (s: Size, rot: number): Size => (quarter(rot) % 2 ? { width: s.height, height: s.width } : s);

/**
 * A pointer at (px, py) inside the displayed page box (bw × bh CSS pixels, the page turned `rot`
 * degrees clockwise) → view points of the unturned page.
 */
export function screenToView(px: number, py: number, bw: number, bh: number, view: Size, rot: number): { x: number; y: number } {
  const u = bw > 0 ? px / bw : 0, v = bh > 0 ? py / bh : 0, W = view.width, H = view.height;
  switch (quarter(rot)) {
    case 1: return { x: v * W, y: (1 - u) * H };
    case 2: return { x: (1 - u) * W, y: (1 - v) * H };
    case 3: return { x: (1 - v) * W, y: u * H };
    default: return { x: u * W, y: v * H };
  }
}

/** A movement of (dx, dy) on screen (arrow keys) → the same movement in view points of a page turned `rot`. */
export function screenDelta(dx: number, dy: number, rot: number): { x: number; y: number } {
  switch (quarter(rot)) {
    case 1: return { x: dy, y: 0 - dx };
    case 2: return { x: 0 - dx, y: 0 - dy };
    case 3: return { x: 0 - dy, y: dx };
    default: return { x: dx, y: dy };
  }
}

export interface Box { x: number; y: number; width: number; height: number }

/**
 * PDF content matrix [a b c d e f] that maps displayed points (origin bottom-left, y up, the page as
 * shown with its own /Rotate `r0`) to the page's user space, for a crop box `crop`.
 */
export function userMatrix(crop: Box, r0: number): [number, number, number, number, number, number] {
  const { x, y, width: w, height: h } = crop;
  switch (quarter(r0)) {
    case 1: return [0, 1, -1, 0, x + w, y];
    case 2: return [-1, 0, 0, -1, x + w, y + h];
    case 3: return [0, -1, 1, 0, x, y + h];
    default: return [1, 0, 0, 1, x, y];
  }
}

/** A view point (top-left origin, y down) → user-space point of a page with crop box `crop` and /Rotate `r0`. */
export function viewToUser(px: number, py: number, crop: Box, r0: number): { x: number; y: number } {
  const H = quarter(r0) % 2 ? crop.width : crop.height;
  const [a, b, c, d, e, f] = userMatrix(crop, r0);
  const dx = px, dy = H - py;
  return { x: a * dx + c * dy + e, y: b * dx + d * dy + f };
}

/** CSS percentages of an object's box over its page. */
export function toPercent(o: Pick<Obj, 'x' | 'y' | 'w' | 'h'>, page: Size): { left: string; top: string; width: string; height: string } {
  const p = (v: number, of: number) => `${(v / of) * 100}%`;
  return { left: p(o.x, page.width), top: p(o.y, page.height), width: p(o.w, page.width), height: p(o.h, page.height) };
}

/* ---------------- Objects ---------------- */

/** Normalised rectangle through two points. */
export const span = (ax: number, ay: number, bx: number, by: number) =>
  ({ x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) });

/** Freehand points in view space. */
export function penPoints(o: Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'pts'>): number[] {
  return (o.pts ?? []).map((v, i) => (i % 2 ? o.y + v * o.h : o.x + v * o.w));
}

/** Box and normalised points of a freehand stroke drawn through view points [x0, y0, x1, y1, …]. */
export function penFromPoints(p: number[]): { x: number; y: number; w: number; h: number; pts: number[] } {
  const xs = p.filter((_, i) => i % 2 === 0), ys = p.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  return { x, y, w, h, pts: p.map((v, i) => (i % 2 ? (h ? (v - y) / h : 0.5) : (w ? (v - x) / w : 0.5))) };
}

/** Default box for `kind` centred at (cx, cy): keyboard "Add to page" and a click without a drag. `aspect` = h / w for images. */
export function placeAt(kind: Kind, cx: number, cy: number, aspect = 1): Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'pts'> {
  const box = (w: number, h: number) => ({ x: cx - w / 2, y: cy - h / 2, w, h });
  switch (kind) {
    case 'line': case 'arrow': return { x: cx - 50, y: cy, w: 100, h: 0 };
    case 'pen': return { ...box(80, 20), pts: [0, 0.5, 0.25, 0, 0.5, 0.5, 0.75, 1, 1, 0.5] };
    case 'highlight': return box(120, 16);
    case 'underline': case 'strike': return box(120, 12);
    case 'note': return box(160, 72);
    case 'text': return box(100, 17);
    case 'image': case 'signature': { const w = 160; return box(w, w * (aspect > 0 && Number.isFinite(aspect) ? aspect : 1)); }
    default: return box(120, 60);
  }
}

/** Box from a drag between two view points, or null when the drag was too small to be one (place a default instead). */
export function fromDrag(kind: Kind, ax: number, ay: number, bx: number, by: number): Pick<Obj, 'x' | 'y' | 'w' | 'h'> | null {
  if (Math.abs(bx - ax) < 3 && Math.abs(by - ay) < 3) return null;
  if (isLine(kind)) return { x: ax, y: ay, w: bx - ax, h: by - ay };
  const r = span(ax, ay, bx, by);
  return { ...r, w: Math.max(MIN, r.w), h: Math.max(MIN, r.h) };
}

/** Whether (x, y) touches the object; `tol` is slack in points. Boxes count anywhere inside. */
export function hit(o: Obj, x: number, y: number, tol: number): boolean {
  const m = tol + (o.width || 0) / 2;
  if (isLine(o.kind)) return distSeg(x, y, o.x, o.y, o.x + o.w, o.y + o.h) <= m;
  if (o.kind === 'pen') {
    const p = penPoints(o);
    if (p.length < 4) return p.length === 2 && Math.hypot(x - p[0], y - p[1]) <= m;
    for (let i = 0; i + 3 < p.length; i += 2) if (distSeg(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= m) return true;
    return false;
  }
  return x >= o.x - tol && x <= o.x + o.w + tol && y >= o.y - tol && y <= o.y + o.h + tol;
}

/** Id of the topmost object on `page` under (x, y), or -1. */
export function hitTest(objs: Obj[], page: number, x: number, y: number, tol: number): number {
  for (let i = objs.length - 1; i >= 0; i--) if (objs[i].page === page && hit(objs[i], x, y, tol)) return objs[i].id;
  return -1;
}

/** The resize handle: a line's end, a box's bottom-right corner (the same formula). */
export const handleOf = (o: Pick<Obj, 'x' | 'y' | 'w' | 'h'>) => ({ x: o.x + o.w, y: o.y + o.h });
export const onHandle = (o: Obj, x: number, y: number, tol: number) => { const h = handleOf(o); return Math.hypot(x - h.x, y - h.y) <= tol; };

export const moveBy = (o: Obj, dx: number, dy: number): Obj => ({ ...o, x: o.x + dx, y: o.y + dy });

/**
 * Drag the handle to (px, py). Lines move their end; images and signatures keep their aspect ratio;
 * text scales its font size with the height (its box is re-measured by `fit`); boxes stay ≥ MIN.
 */
export function resizeTo(o: Obj, px: number, py: number): Obj {
  if (isLine(o.kind)) return { ...o, w: px - o.x, h: py - o.y };
  if (o.kind === 'text') {
    const size = o.size ?? 14;
    return { ...o, size: Math.round(Math.min(400, Math.max(4, size * Math.max(MIN, py - o.y) / (o.h || 1))) * 10) / 10 };
  }
  const w = Math.max(MIN, px - o.x);
  if (keepsAspect(o.kind)) return { ...o, w, h: w * (o.w ? o.h / o.w : 1) };
  return { ...o, w, h: Math.max(MIN, py - o.y) };
}

/** Keyboard resize (Alt + arrows): move the handle by (dx, dy). Text changes size with up/down. */
export const resizeBy = (o: Obj, dx: number, dy: number): Obj => resizeTo(o, o.x + o.w + dx, o.y + o.h + (o.kind === 'text' ? dy * (o.h / (o.size || 14)) : dy));

export type Measure = (s: string, size: number, font: Font) => number;

/** Lines a text or note object shows: text breaks at line breaks; notes also wrap inside the box. */
export function linesOf(o: Obj, measure: Measure): string[] {
  const t = o.text ?? '';
  const size = o.size ?? 12, font = o.font ?? 'helvetica';
  if (o.kind === 'note') return wrapText(t, Math.max(1, o.w - 2 * NOTE_PAD), (s) => measure(s, size, font));
  return t.split(/\r\n?|\n/);
}

/** Text boxes fit their content; notes grow tall enough for their text. Others are returned unchanged. */
export function fit(o: Obj, measure: Measure): Obj {
  const size = o.size ?? 12;
  if (o.kind === 'text') {
    const lines = linesOf(o, measure);
    const w = Math.max(MIN, ...lines.map((l) => measure(l, size, o.font ?? 'helvetica')));
    return { ...o, w, h: Math.max(1, lines.length) * size * LINE_HEIGHT };
  }
  if (o.kind === 'note') {
    const need = linesOf(o, measure).length * size * LINE_HEIGHT + 2 * NOTE_PAD;
    return need > o.h ? { ...o, h: need } : o;
  }
  return o;
}

/** Three points of an arrow head at (x2, y2), for a line `w` thick. */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, w: number): number[] {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(6, w * 4);
  return [x2, y2, x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45), x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)];
}

/** "M x y L x y …" through view points (for SVG on screen and pdf-lib's drawSvgPath, both y down). */
export function pathOf(p: number[]): string {
  if (p.length < 2) return '';
  const r = (v: number) => Math.round(v * 100) / 100;
  let d = `M ${r(p[0])} ${r(p[1])}`;
  if (p.length === 2) return `${d} L ${r(p[0] + 0.01)} ${r(p[1])}`; // a single tap still leaves a dot
  for (let i = 2; i + 1 < p.length; i += 2) d += ` L ${r(p[i])} ${r(p[i + 1])}`;
  return d;
}

/** Short description for lists and screen readers. */
export function describe(o: Obj): string {
  const name = TOOL_NAMES[o.kind];
  const t = (o.text ?? '').replace(/\s+/g, ' ').trim();
  return (o.kind === 'text' || o.kind === 'note') && t ? `${name}: ${t.length > 24 ? `${t.slice(0, 24)}…` : t}` : name;
}

/* ---------------- Pages ---------------- */

export const startDoc = (sizes: Size[], nextId: () => number): Doc =>
  ({ pages: sizes.map((size, i) => ({ id: nextId(), src: i + 1, rotate: 0 as Rotation, size })), objs: [] });

export function rotatePage(d: Doc, id: number, by: number): Doc {
  return { ...d, pages: d.pages.map((p) => (p.id === id ? { ...p, rotate: addRotation(p.rotate, by) } : p)) };
}

export function movePage(d: Doc, id: number, by: -1 | 1): Doc {
  const i = d.pages.findIndex((p) => p.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= d.pages.length) return d;
  const pages = [...d.pages];
  [pages[i], pages[j]] = [pages[j], pages[i]];
  return { ...d, pages };
}

/** Copy a page right after itself, with copies of its objects. */
export function duplicatePage(d: Doc, id: number, nextId: () => number): Doc {
  const i = d.pages.findIndex((p) => p.id === id);
  if (i < 0) return d;
  const copy = { ...d.pages[i], id: nextId() };
  const objs = d.objs.filter((o) => o.page === id).map((o) => ({ ...o, id: nextId(), page: copy.id }));
  return { pages: [...d.pages.slice(0, i + 1), copy, ...d.pages.slice(i + 1)], objs: [...d.objs, ...objs] };
}

/** A blank page after `afterId`, the size of that page as displayed. */
export function insertBlank(d: Doc, afterId: number, nextId: () => number): Doc {
  const i = d.pages.findIndex((p) => p.id === afterId);
  const ref = d.pages[i];
  if (!ref) return d;
  const blank: PageItem = { id: nextId(), src: null, rotate: 0, size: dispSize(ref.size, ref.rotate) };
  return { ...d, pages: [...d.pages.slice(0, i + 1), blank, ...d.pages.slice(i + 1)] };
}

/** Remove a page and its objects. The last page is kept. */
export function deletePage(d: Doc, id: number): Doc {
  if (d.pages.length <= 1 || !d.pages.some((p) => p.id === id)) return d;
  return { pages: d.pages.filter((p) => p.id !== id), objs: d.objs.filter((o) => o.page !== id) };
}

/** True when the page list is the source unchanged (same order, no rotation, nothing added or removed). */
export const isIdentity = (pages: PageItem[], total: number) =>
  pages.length === total && pages.every((p, i) => p.src === i + 1 && p.rotate === 0);

/** The page list as a B13 plan for buildFromPlan. */
export const toPlan = (pages: PageItem[]): Plan =>
  pages.map((p) => (p.src === null ? { page: null, rotate: p.rotate, size: [p.size.width, p.size.height] as [number, number] } : { page: p.src - 1, rotate: p.rotate }));

/** "3 edits on 2 pages" (only objects on pages that still exist). */
export function summary(d: Doc, noun: string): string {
  const ids = new Set(d.pages.map((p) => p.id));
  const objs = d.objs.filter((o) => ids.has(o.page));
  const pages = new Set(objs.map((o) => o.page)).size;
  const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  return objs.length ? `${pl(objs.length, noun)} on ${pl(pages, 'page')}` : `No ${noun}s`;
}

/* ---------------- Undo / redo ---------------- */

export interface History<T> { past: T[]; present: T; future: T[]; key: string }
export const LIMIT = 100;
export const history = <T>(d: T): History<T> => ({ past: [], present: d, future: [], key: '' });

/** Record a new state. Commits in a row with the same non-empty `key` (one drag, a run of nudges) merge into one undo step. */
export function commit<T>(h: History<T>, d: T, key = ''): History<T> {
  if (d === h.present) return h;
  if (key && key === h.key) return { ...h, present: d, future: [] };
  return { past: [...h.past, h.present].slice(-LIMIT), present: d, future: [], key };
}
export const endGesture = <T>(h: History<T>): History<T> => (h.key ? { ...h, key: '' } : h);
export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], key: '' };
}
export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), key: '' };
}

/* ---------------- Signatures ---------------- */

/** Smallest box holding every pixel with alpha ≥ `minAlpha` in RGBA data of w × h, padded by `pad`; null if empty. */
export function trimBox(rgba: ArrayLike<number>, w: number, h: number, minAlpha = 16, pad = 2): { x: number; y: number; w: number; h: number } | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] < minAlpha) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * Fade a light background out of a scanned or photographed signature, in place: pixels lighter
 * than `level` (0..255 luma) lose opacity linearly until pure white is fully transparent.
 */
export function whiteToAlpha(rgba: Uint8ClampedArray, level = 200): void {
  const span = Math.max(1, 255 - level);
  for (let i = 0; i < rgba.length; i += 4) {
    const luma = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    if (luma > level) rgba[i + 3] = Math.round(rgba[i + 3] * Math.max(0, (255 - luma) / span));
  }
}

/* ---------------- Form fields ---------------- */

export type FieldKind = 'text' | 'check' | 'choice' | 'radio' | 'other';
export type FieldValue = string | boolean;
export interface FieldInfo { name: string; kind: FieldKind; value: FieldValue; options: string[]; readOnly: boolean; multiline: boolean; maxLength?: number }
export interface FieldEdit { name: string; kind: FieldKind; value: FieldValue }

/** Values to show in the form inputs, by field name. */
export const fieldDefaults = (fields: FieldInfo[]): Record<string, FieldValue> => Object.fromEntries(fields.map((f) => [f.name, f.value]));

/**
 * The fields to change: only editable fields whose value differs from the file's. Text is cut to
 * the field's maximum length; a choice must be one of the field's options ('' clears a list).
 */
export function fieldEdits(fields: FieldInfo[], values: Record<string, FieldValue | undefined>): FieldEdit[] {
  const out: FieldEdit[] = [];
  for (const f of fields) {
    const v = values[f.name];
    if (f.readOnly || f.kind === 'other' || v === undefined) continue;
    if (f.kind === 'check') {
      const b = v === true || v === 'true';
      if (b !== (f.value === true)) out.push({ name: f.name, kind: f.kind, value: b });
      continue;
    }
    let s = String(v);
    if (f.kind === 'text') {
      if (f.maxLength !== undefined && f.maxLength > 0) s = [...s].slice(0, f.maxLength).join('');
      if (!f.multiline) s = s.replace(/\r\n?|\n/g, ' ');
    } else if (s !== '' && !f.options.includes(s)) continue;
    if (s !== String(f.value ?? '')) out.push({ name: f.name, kind: f.kind, value: s });
  }
  return out;
}
