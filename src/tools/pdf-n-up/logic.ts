// Page layout maths for the PDF layout tools (n-up, booklet, crop, resize, margins). Pure; all sizes in PDF points
// (1/72 inch) unless named mm. "Visual" means as a viewer shows the page (its /Rotate applied); "user" means the
// page's own coordinate space. Rotations are the page's clockwise /Rotate: 0, 90, 180, 270.

export type Paper = 'A3' | 'A4' | 'A5' | 'Letter' | 'Legal';
/** Portrait width × height in points. */
export const PAPERS: Record<Paper, [number, number]> = {
  A3: [841.89, 1190.55],
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
  Letter: [612, 792],
  Legal: [612, 1008],
};
export const asPaper = (p: string): Paper => (p in PAPERS ? (p as Paper) : 'A4');

export const mmToPt = (mm: number) => (mm * 72) / 25.4;
export const ptToMm = (pt: number) => (pt * 25.4) / 72;

export interface Box { x: number; y: number; w: number; h: number }
/** Sides in points, as seen on screen (visual) or in the page's own space (user). */
export interface Sides { top: number; right: number; bottom: number; left: number }

const quarter = (r: number) => ((Math.round(r / 90) % 4) + 4) % 4;
/** Width × height as shown, for a box of w × h with clockwise rotation r. */
export const visualSize = (w: number, h: number, r: number): [number, number] => (quarter(r) % 2 ? [h, w] : [w, h]);

/**
 * Margins given for the sides as seen on screen, moved to the page's own sides.
 * With /Rotate 90 (clockwise) the page's left edge is shown at the top, so a visual top margin is a user left margin.
 */
export function visualToUser(m: Sides, r: number): Sides {
  const vis = [m.top, m.right, m.bottom, m.left];
  const q = quarter(r);
  const user = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) user[(i - q + 4) % 4] = vis[i];
  return { top: user[0], right: user[1], bottom: user[2], left: user[3] };
}

/** The box with these (user) margins cut off; null when less than 1 pt would be left. */
export function shrinkBox(b: Box, m: Sides): Box | null {
  const w = b.w - m.left - m.right, h = b.h - m.top - m.bottom;
  if (!(w >= 1 && h >= 1)) return null;
  return { x: b.x + m.left, y: b.y + m.bottom, w, h };
}

/** The box grown by these (user) margins. */
export const growBox = (b: Box, m: Sides): Box => ({ x: b.x - m.left, y: b.y - m.bottom, w: b.w + m.left + m.right, h: b.h + m.top + m.bottom });

/** Largest scale and centred offset that fit a w × h item into a cw × ch cell. */
export function fitInto(cw: number, ch: number, w: number, h: number): { scale: number; x: number; y: number } {
  if (!(w > 0 && h > 0 && cw > 0 && ch > 0)) return { scale: 0, x: 0, y: 0 };
  const scale = Math.min(cw / w, ch / h);
  return { scale, x: (cw - w * scale) / 2, y: (ch - h * scale) / 2 };
}

export const NUP_COUNTS = [2, 4, 6, 8, 9, 16] as const;

export interface NupLayout { sheet: [number, number]; cols: number; rows: number; scale: number; cells: Box[] }

/**
 * Pages per sheet: tries every cols × rows that holds `n`, on the portrait and landscape sheet, and keeps the one
 * where a page of pw × ph is drawn largest (ties keep portrait). Cells run left to right, top to bottom.
 */
export function nupLayout(n: number, paper: [number, number], pw: number, ph: number, margin = 0, gap = 0): NupLayout {
  let best: NupLayout | null = null;
  const [a, b] = paper[0] <= paper[1] ? paper : [paper[1], paper[0]];
  for (const sheet of [[a, b], [b, a]] as [number, number][]) {
    for (let cols = 1; cols <= n; cols++) {
      if (n % cols) continue;
      const rows = n / cols;
      const cw = (sheet[0] - 2 * margin - (cols - 1) * gap) / cols;
      const ch = (sheet[1] - 2 * margin - (rows - 1) * gap) / rows;
      if (cw <= 0 || ch <= 0) continue;
      const scale = fitInto(cw, ch, pw, ph).scale;
      if (best && scale <= best.scale + 1e-9) continue;
      const cells: Box[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) cells.push({ x: margin + c * (cw + gap), y: sheet[1] - margin - (r + 1) * ch - r * gap, w: cw, h: ch });
      }
      best = { sheet, cols, rows, scale, cells };
    }
  }
  return best ?? { sheet: [a, b], cols: 1, rows: n, scale: 0, cells: [] };
}

/**
 * Saddle-stitch booklet: the page pairs [left, right] for each printed side, front then back of sheet 1, then sheet 2…
 * Pages are 1-based; 0 is a blank filler (the count is padded to a multiple of 4). 8 pages -> [8,1] [2,7] [6,3] [4,5].
 */
export function bookletSheets(n: number): [number, number][] {
  if (!(n >= 1)) return [];
  const total = Math.ceil(n / 4) * 4;
  const p = (k: number) => (k <= n ? k : 0);
  const out: [number, number][] = [];
  for (let i = 0; i < total / 4; i++) {
    out.push([p(total - 2 * i), p(2 * i + 1)], [p(2 * i + 2), p(total - 2 * i - 1)]);
  }
  return out;
}

/**
 * Where to draw an embedded page (its user box w × h, page rotation r) so that it shows upright, scaled by s,
 * with its visual bottom-left corner at (x, y). `rotate` is the counter-clockwise angle for pdf-lib's drawPage.
 */
export function placePage(x: number, y: number, s: number, w: number, h: number, r: number): { x: number; y: number; rotate: number } {
  switch (quarter(r)) {
    case 1: return { x, y: y + s * w, rotate: -90 };
    case 2: return { x: x + s * w, y: y + s * h, rotate: 180 };
    case 3: return { x: x + s * h, y, rotate: 90 };
    default: return { x, y, rotate: 0 };
  }
}

/**
 * Resize a page (user box b, rotation r) onto paper: the new user size, and the transform new = s·(p − b.origin) + (tx, ty)
 * that scales the content to fit and centres it. Orientation 'auto' follows the page as shown.
 */
export function resizePlan(b: Box, r: number, paper: [number, number], orient: 'auto' | 'portrait' | 'landscape') {
  const [vw, vh] = visualSize(b.w, b.h, r);
  const [pa, pb] = paper[0] <= paper[1] ? paper : [paper[1], paper[0]];
  const landscape = orient === 'landscape' || (orient === 'auto' && vw > vh);
  const [tw, th] = landscape ? [pb, pa] : [pa, pb];
  const [W, H] = visualSize(tw, th, r); // back to the page's own axes
  const f = fitInto(W, H, b.w, b.h);
  return { W, H, s: f.scale, tx: f.x, ty: f.y };
}

/**
 * White space around the content of rendered RGBA pixels: margins in pixels (visual sides), or null for a blank page.
 * A pixel counts as content when any channel is below `level` and it is not transparent.
 */
export function contentBox(rgba: ArrayLike<number>, w: number, h: number, level = 235): Sides | null {
  let top = h, bottom = -1, left = w, right = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (rgba[i + 3] > 16 && (rgba[i] < level || rgba[i + 1] < level || rgba[i + 2] < level)) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }
  if (bottom < 0) return null;
  return { top, right: w - 1 - right, bottom: h - 1 - bottom, left };
}

/** Parse four margin inputs in mm into points; error for junk or negatives. */
export function marginsPt(mm: { top: number; right: number; bottom: number; left: number }, max = 500): { m: Sides; error: null } | { m: null; error: string } {
  for (const v of Object.values(mm)) {
    if (!Number.isFinite(v)) return { m: null, error: 'Enter each margin in millimetres (0 or more).' };
    if (v < 0) return { m: null, error: 'Margins cannot be negative.' };
    if (v > max) return { m: null, error: `Keep margins under ${max} mm.` };
  }
  return { m: { top: mmToPt(mm.top), right: mmToPt(mm.right), bottom: mmToPt(mm.bottom), left: mmToPt(mm.left) }, error: null };
}

/** Name the closest paper size for a page of w × h points (either orientation, within 2 pt), or null. */
export function paperName(w: number, h: number): string | null {
  const [a, b] = w <= h ? [w, h] : [h, w];
  for (const [name, [pw, ph]] of Object.entries(PAPERS)) if (Math.abs(a - pw) < 2 && Math.abs(b - ph) < 2) return name;
  return null;
}
