// Redaction boxes. Boxes are kept in PDF points of the page as displayed (rotation applied), with the
// origin at the top-left, so the same numbers work on screen (as percentages) and on the rasterised page.

export interface Box { id: number; page: number; x: number; y: number; w: number; h: number }
export interface Size { width: number; height: number }

/** Smallest box kept from a drag, in points (a click without a drag is ignored). */
export const MIN_BOX = 2;

/** Rectangle between two drag points (any direction), clamped to the page. Null if too small. */
export function rectFromDrag(ax: number, ay: number, bx: number, by: number, page: Size): Omit<Box, 'id' | 'page'> | null {
  const cl = (v: number, max: number) => Math.min(max, Math.max(0, v));
  const x1 = cl(Math.min(ax, bx), page.width), x2 = cl(Math.max(ax, bx), page.width);
  const y1 = cl(Math.min(ay, by), page.height), y2 = cl(Math.max(ay, by), page.height);
  if (x2 - x1 < MIN_BOX || y2 - y1 < MIN_BOX) return null;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

/** A pointer position over an element of `rendered` CSS pixels -> page points. */
export function toPoints(px: number, py: number, rendered: Size, page: Size): { x: number; y: number } {
  return { x: (px / rendered.width) * page.width, y: (py / rendered.height) * page.height };
}

/** Box in pixels of a canvas rendered from the page at (canvas size). Rounded outwards so nothing peeks through. */
export function toPixels(b: Pick<Box, 'x' | 'y' | 'w' | 'h'>, page: Size, canvas: Size): { x: number; y: number; w: number; h: number } {
  const sx = canvas.width / page.width, sy = canvas.height / page.height;
  const x = Math.floor(b.x * sx), y = Math.floor(b.y * sy);
  return { x, y, w: Math.ceil((b.x + b.w) * sx) - x, h: Math.ceil((b.y + b.h) * sy) - y };
}

/** CSS percentages for drawing a box over the page preview. */
export function toPercent(b: Pick<Box, 'x' | 'y' | 'w' | 'h'>, page: Size): { left: string; top: string; width: string; height: string } {
  const p = (v: number, of: number) => `${(v / of) * 100}%`;
  return { left: p(b.x, page.width), top: p(b.y, page.height), width: p(b.w, page.width), height: p(b.h, page.height) };
}

/** Check a box typed in by number (points from the top-left). */
export function validateBox(x: number, y: number, w: number, h: number, page: Size): string | null {
  if (![x, y, w, h].every(Number.isFinite)) return 'Enter numbers for X, Y, width and height.';
  if (x < 0 || y < 0) return 'X and Y start at 0 (top-left corner).';
  if (w < MIN_BOX || h < MIN_BOX) return `Width and height must be at least ${MIN_BOX} pt.`;
  if (x + w > page.width + 0.01 || y + h > page.height + 0.01)
    return `The box must fit the page (${Math.round(page.width)} × ${Math.round(page.height)} pt).`;
  return null;
}

/** Sorted, unique page numbers that have at least one box. */
export const pagesWithBoxes = (boxes: Box[]) => [...new Set(boxes.map((b) => b.page))].sort((a, b) => a - b);
