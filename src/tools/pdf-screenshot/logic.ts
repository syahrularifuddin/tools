// Region maths for PDF screenshots. Regions are in PDF points (1/72 inch), measured from the
// page's top-left corner as it is shown (rotation applied).

export interface Region { x: number; y: number; w: number; h: number }

const MIN = 1;

/** Keep a region inside a page of (pw × ph) points, at least 1 point wide and tall. NaN parts fall back to the full page. */
export function clampRegion(r: Partial<Region>, pw: number, ph: number): Region {
  const num = (v: number | undefined, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const x = Math.min(Math.max(0, num(r.x, 0)), Math.max(0, pw - MIN));
  const y = Math.min(Math.max(0, num(r.y, 0)), Math.max(0, ph - MIN));
  const w = Math.min(Math.max(MIN, num(r.w, pw - x)), pw - x);
  const h = Math.min(Math.max(MIN, num(r.h, ph - y)), ph - y);
  return { x, y, w, h };
}

/** A region from two corner points dragged in any direction. */
export function rectFrom(x0: number, y0: number, x1: number, y1: number): Region {
  return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
}

/** Pixel crop of a region on a page rendered at `scale` px per point into a (cw × ch) canvas. Edges are rounded and kept inside. */
export function cropPixels(r: Region, scale: number, cw: number, ch: number): Region {
  const x0 = Math.min(cw - 1, Math.max(0, Math.round(r.x * scale)));
  const y0 = Math.min(ch - 1, Math.max(0, Math.round(r.y * scale)));
  const x1 = Math.min(cw, Math.max(x0 + 1, Math.round((r.x + r.w) * scale)));
  const y1 = Math.min(ch, Math.max(y0 + 1, Math.round((r.y + r.h) * scale)));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** True when the region covers the whole page (within half a point). */
export const isWholePage = (r: Region, pw: number, ph: number) =>
  r.x < 0.5 && r.y < 0.5 && Math.abs(r.w - pw) < 0.5 && Math.abs(r.h - ph) < 0.5;
