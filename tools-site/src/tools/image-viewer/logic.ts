// Zoom and pan maths for the viewer. The image is drawn at (x, y) in viewport pixels with `scale`.

export interface View { scale: number; x: number; y: number }
export const MIN_SCALE = 0.02, MAX_SCALE = 32;

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/** Centred, whole image visible, never enlarged past 100 %. */
export function fitView(iw: number, ih: number, vw: number, vh: number): View {
  const scale = clampScale(Math.min(1, vw / iw, vh / ih));
  return { scale, x: (vw - iw * scale) / 2, y: (vh - ih * scale) / 2 };
}

/** Zoom by `factor` keeping the image point under (px, py) in place. */
export function zoomAt(v: View, factor: number, px: number, py: number): View {
  const scale = clampScale(v.scale * factor);
  const k = scale / v.scale;
  return { scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
}

/** Set an absolute zoom (e.g. 100 %) around the viewport centre. */
export const zoomTo = (v: View, scale: number, vw: number, vh: number) => zoomAt(v, scale / v.scale, vw / 2, vh / 2);

/** Keep at least `margin` px of the image inside the viewport while panning. */
export function clampPan(v: View, iw: number, ih: number, vw: number, vh: number, margin = 48): View {
  const w = iw * v.scale, h = ih * v.scale;
  const mx = Math.min(margin, w), my = Math.min(margin, h);
  return { ...v, x: Math.min(vw - mx, Math.max(mx - w, v.x)), y: Math.min(vh - my, Math.max(my - h, v.y)) };
}

/** Previous/next with wrap-around. */
export const wrap = (i: number, n: number) => (n ? ((i % n) + n) % n : 0);
